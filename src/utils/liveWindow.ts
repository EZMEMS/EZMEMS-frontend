import type { LiveTimeline } from "../config/types";

export function liveWindow(
  policy: LiveTimeline,
  now: number,
  latest: number | null,
  period: number,
) {
  const to = policy.mode === "continuous" ? now - policy.delayMs : latest;
  return to === null ? null : { from: to - period, to };
}

// Stable indices survive prefix compaction. Only late inserts shift existing entries.
export class TimeQueue<T> {
  private data: (T | undefined)[] = [];
  private offset = 0;
  first = 0;
  constructor(private time: (item: T) => number) {}
  get end() {
    return this.offset + this.data.length;
  }
  get length() {
    return this.end - this.first;
  }
  at(index: number) {
    return this.data[index - this.offset]!;
  }
  lowerBound(time: number) {
    let lo = this.first,
      hi = this.end;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (this.time(this.at(mid)) < time) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  push(item: T) {
    this.data.push(item);
  }
  insert(index: number, item: T) {
    this.data.splice(index - this.offset, 0, item);
  }
  slice(from = this.first, to = this.end): T[] {
    return this.data.slice(from - this.offset, to - this.offset) as T[];
  }
  trim(before: number) {
    const start = this.first;
    while (this.length && this.time(this.at(this.first)) < before)
      this.data[this.first++ - this.offset] = undefined;
    if (this.first !== start && (this.first - this.offset) * 2 >= this.data.length) {
      this.data = this.data.slice(this.first - this.offset);
      this.offset = this.first;
    }
    return start !== this.first;
  }
}
