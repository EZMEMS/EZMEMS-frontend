import { batchPolicy, means, type Rule } from "./averaging";
import { formatTelemetry, type Point } from "./formatTelemetry";
import { TimeQueue } from "./liveWindow";
import type { Units } from "./registry";
import type { Property } from "./telemetryProperties";
import type { Timed, Wire } from "./telemetryRows";

interface Group {
  point: Point;
  first: number;
  end: number;
  measurements: Wire | undefined;
}

export interface Reading {
  value: number;
  deviceTime: number;
  receivedAt: unknown;
}

const groups = () => new TimeQueue<Group>((g) => g.point.timestamp);

export class LiveStream {
  readonly raw = new TimeQueue<Timed>((r) => r.deviceTime);
  display = groups();
  tail: Group | undefined;
  // Half-open absolute indices. No second pending queue or per-mean sample lists.
  released = 0;
  private visible = 0;
  private start = 0;
  private deadline = Infinity;
  private replay = false;
  private period = 0;
  // Keep the old cut for a partially expired first mean, never its expired rows.
  private boundary: number | undefined;
  private rule: Rule;
  readonly channels = new Map<string, Reading>();
  constructor(
    readonly property: Property,
    rule: Rule,
  ) {
    this.rule = rule;
  }
  get pending() {
    return this.raw.end - this.released;
  }

  admit(row: Timed, now: number, limit: number) {
    const q = this.raw;
    const time = row.deviceTime;
    const i = q.length && time <= q.at(q.end - 1).deviceTime ? q.lowerBound(time) : q.end;
    if (i < q.end && q.at(i).deviceTime === time) {
      const old = q.at(i).wire;
      return this.rule.fields.some(
        (k) =>
          !Object.is(old[k], row.wire[k]) || Object.hasOwn(old, k) !== Object.hasOwn(row.wire, k),
      )
        ? "conflict"
        : "duplicate";
    }
    if (q.length >= limit) return "overflow";
    if (i === q.end) q.push(row);
    else {
      q.insert(i, row);
      if (i < this.released) this.released++;
      if (i < this.visible) this.replay = true;
    }
    if (this.pending) {
      this.deadline = Math.min(this.deadline, now + this.rule.bufferMs);
      if (q.at(q.end - 1).deviceTime - q.at(this.released).deviceTime >= this.rule.bufferMs)
        this.release();
    }
    return i === q.end - 1 ? "accepted" : "late";
  }

  release() {
    this.released = this.raw.end;
    this.deadline = Infinity;
  }

  hold(row: Timed) {
    if (this.property !== "ABS" && this.property !== "T90" && this.property !== "UV") return;
    for (const field of this.rule.fields) {
      const value = row.wire[field];
      if (
        typeof value === "number" &&
        Number.isFinite(value) &&
        row.deviceTime > (this.channels.get(field)?.deviceTime ?? -Infinity)
      )
        this.channels.set(field, {
          value,
          deviceTime: row.deviceTime,
          receivedAt: row.receivedAt,
        });
    }
  }

  private group(first: number, end: number, units: Units, average: boolean): Group {
    const sample = this.raw.at(end - 1);
    const measurements = average ? means(this.raw.slice(first, end), this.rule) : undefined;
    return { first, end, measurements, point: formatTelemetry(sample, units, measurements) };
  }

  // A closed mean ends at the first sample spanning the configured interval.
  // A quiet incomplete group is replaceable, and never defines the next boundary.
  advance(
    now: number,
    from: number,
    to: number,
    period: number,
    units: Units,
    rule: Rule,
    rebuild: boolean,
  ) {
    if (now >= this.deadline) this.release();
    const q = this.raw;
    const samePolicy = rule === this.rule && period === this.period;
    this.period = period;
    const reset = rebuild || this.replay || rule !== this.rule;
    if (
      !reset &&
      (!q.length || q.at(q.first).deviceTime >= from) &&
      (this.visible >= this.released || q.at(this.visible).deviceTime > to)
    )
      return false;
    this.rule = rule;
    this.replay = false;
    // Catch up optical holds on wake even if the chart interval has already moved past them.
    if (this.property === "ABS" || this.property === "T90" || this.property === "UV") {
      for (
        let i = reset ? q.first : this.visible;
        i < this.released && q.at(i).deviceTime <= to;
        i++
      )
        this.hold(q.at(i));
    }
    const removed = q.length > 0 && q.at(q.first).deviceTime < from && q.trim(from);
    if (this.released < q.first) this.released = q.first;
    if (!this.pending) this.deadline = Infinity;
    const policy = batchPolicy(rule, period);
    if (removed) this.display.trim(from);
    const head = this.display.at(this.display.first);
    if (!samePolicy || (this.boundary !== undefined && this.boundary < from))
      this.boundary = undefined;
    if (samePolicy && head && head.first < q.first) this.boundary = head.point.timestamp;
    if (reset) {
      this.display = groups();
      this.start = this.visible = q.first;
      this.tail = undefined;
    } else if (removed) {
      // Recalculate the clipped first group without changing later boundaries.
      if (head && head.first < q.first)
        Object.assign(head, this.group(q.first, head.end, units, policy.average));
      this.start = Math.max(this.start, q.first);
      this.visible = Math.max(this.visible, q.first);
    }
    while (this.visible < this.released && q.at(this.visible).deviceTime <= to) {
      const last = q.at(this.visible++);
      if (
        policy.average &&
        last.deviceTime !== this.boundary &&
        last.deviceTime - q.at(this.start).deviceTime < policy.span
      )
        continue;
      this.display.push(this.group(this.start, this.visible, units, policy.average));
      this.start = this.visible;
    }
    this.tail =
      this.visible > this.start ? this.group(this.start, this.visible, units, true) : undefined;
    return true;
  }

  reformat(units: Units) {
    for (let i = this.display.first; i < this.display.end; i++) {
      const g = this.display.at(i);
      g.point = formatTelemetry(g.point.sample, units, g.measurements);
    }
    if (this.tail)
      this.tail.point = formatTelemetry(this.tail.point.sample, units, this.tail.measurements);
  }
}
