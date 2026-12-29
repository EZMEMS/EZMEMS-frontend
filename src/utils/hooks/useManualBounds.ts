import { useLayoutEffect, useRef } from "react";
import { manualBounds } from "../singleChart";
export function useManualBounds(
  scope: string,
  custom: boolean | undefined,
  range: Parameters<typeof manualBounds>[0],
) {
  const last = useRef<{
    scope: string;
    bounds: NonNullable<ReturnType<typeof manualBounds>>;
  } | null>(null);
  const bounds = manualBounds(range);
  useLayoutEffect(() => {
    if (!custom || last.current?.scope !== scope) last.current = null;
    if (custom && bounds) last.current = { scope, bounds };
  });
  return custom
    ? (bounds ?? (last.current?.scope === scope ? last.current.bounds : undefined))
    : undefined;
}
