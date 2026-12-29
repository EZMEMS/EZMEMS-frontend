import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { timePercent, type Domain } from "../../utils/chartPresentation";
import { closest, localLabel } from "../../utils/singleChart";

type Part = "start" | "end" | "slide";
interface Drag {
  id: number;
  part: Part;
  x: number;
  start: number;
  end: number;
}
export function TimeBrush({
  points,
  domain,
  zoom,
  onZoom,
  finish,
}: {
  points: readonly { timestamp: number }[];
  domain: Domain;
  zoom: Domain | null;
  finish: (zoom: Domain | null) => void;
  onZoom: (zoom: Domain | null) => void;
}) {
  const pending = useRef<Domain | null>(null);
  const drag = useRef<Drag | null>(null);
  const last = points.length - 1;
  if (last < 1) return null;
  const start = zoom ? closest(points, zoom.from) : 0,
    end = zoom ? closest(points, zoom.to) : last;
  const at = (index: number) => points[index]!.timestamp;
  const left = zoom ? timePercent(zoom.from, domain) : 0;
  const right = zoom ? timePercent(zoom.to, domain) : 100;
  function select(a: number, b: number) {
    if (a === start && b === end) return;
    const selection = a === 0 && b === last ? null : { from: at(a), to: at(b) };
    pending.current = selection;
    onZoom(selection);
    if (!drag.current) finish(selection);
  }
  function down(e: PointerEvent, part: Part) {
    if (e.button !== 0 || drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pending.current = null;
    drag.current = { id: e.pointerId, part, x: e.clientX, start, end };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const box = e.currentTarget.getBoundingClientRect();
    const ms = (domain.to - domain.from) / box.width;
    const target = closest(points, domain.from + (e.clientX - box.left) * ms);
    if (d.part === "start") select(Math.min(target, d.end), d.end);
    else if (d.part === "end") select(d.start, Math.max(target, d.start));
    else {
      const span = d.end - d.start;
      const next = Math.min(last - span, closest(points, at(d.start) + (e.clientX - d.x) * ms));
      select(next, next + span);
    }
  }
  function key(e: KeyboardEvent, part: "start" | "end") {
    const value = part === "start" ? start : end;
    let next = value;
    switch (e.key) {
      case "Home":
        next = 0;
        break;
      case "End":
        next = last;
        break;
      case "ArrowLeft":
      case "ArrowDown":
        next--;
        break;
      case "ArrowRight":
      case "ArrowUp":
        next++;
        break;
      case "Escape":
        onZoom(null);
        e.preventDefault();
        return;
      default:
        return;
    }
    e.preventDefault();
    if (part === "start") select(Math.max(0, Math.min(next, end)), end);
    else select(start, Math.min(last, Math.max(next, start)));
  }
  return (
    <div
      className="time-brush"
      onPointerMove={move}
      onPointerUp={(e) => {
        if (drag.current?.id === e.pointerId && pending.current) finish(pending.current);
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    >
      <div
        className="brush-slide"
        style={{ left: left + "%", width: right - left + "%" }}
        onPointerDown={(e) => down(e, "slide")}
      />
      {(["start", "end"] as const).map((part) => {
        const first = part === "start",
          index = first ? start : end;
        return (
          <button
            key={part}
            role="slider"
            aria-label={"Selection " + part}
            aria-valuemin={first ? 0 : start}
            aria-valuemax={first ? end : last}
            aria-valuenow={index}
            aria-valuetext={localLabel(at(index), "full", true)}
            style={{
              left: (first ? left : right) + "%",
              transform: zoom ? (first ? "translateX(-100%)" : "none") : undefined,
            }}
            onPointerDown={(e) => down(e, part)}
            onKeyDown={(e) => key(e, part)}
          />
        );
      })}
    </div>
  );
}
