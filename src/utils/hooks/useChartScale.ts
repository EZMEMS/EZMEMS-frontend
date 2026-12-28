import { useLayoutEffect, useReducer, useRef } from "react";
import { stabilize, type Bounds, type Scale } from "../chartPresentation";
import type { ScalePolicy } from "../../config/presentation";
export function useChartScale(
  scope: string,
  values: Bounds | null,
  policy: ScalePolicy,
  manual?: Bounds,
) {
  const current = useRef<Scale | null>(null);
  const [, update] = useReducer((n: number) => n + 1, 0);
  const now = performance.now();
  const next = stabilize(
    current.current,
    values,
    JSON.stringify([scope, manual]),
    now,
    policy,
    manual,
  );
  useLayoutEffect(() => {
    current.current = next;
    if (next?.due === undefined) return;
    if (next.due > now) {
      const timer = window.setTimeout(update, next.due - now);
      return () => window.clearTimeout(timer);
    }
    const frame = requestAnimationFrame(() => update());
    return () => cancelAnimationFrame(frame);
  });
  return next;
}
