import { useEffect, useMemo, useState } from "react";
import type { useChartData } from "./useChartData";
import { config } from "../../config";
import { historyZoomMinimum } from "../../config/presentation";
import { formatHistory } from "../formatTelemetry";
import { paramByProperty } from "../registry";
import type { Domain } from "../chartPresentation";
import type { Streams } from "../../svc/chartHistory";

type Chart = ReturnType<typeof useChartData>;
export function needsDetail(
  data: Chart["data"],
  { from, to }: Domain,
  minimum = historyZoomMinimum,
) {
  // One dense trace is enough for a combined plot. Count originals before bars or gap drawing.
  for (const points of Object.values(data)) {
    let count = 0;
    for (const p of points) {
      if (
        p.sample.property !== "ACC" &&
        p.timestamp >= from &&
        p.timestamp <= to &&
        Number.isFinite(p.values[paramByProperty[p.sample.property]]) &&
        ++count >= minimum
      )
        return false;
    }
  }
  return true;
}

export function useRefinement({ history, data, units }: Chart, zoom: Domain | null) {
  const [completed, finish] = useState<Domain | null>(null);
  const [detail, setDetail] = useState<{ owner: typeof history; range: Domain; rows: Streams }>();
  const refined = useMemo(() => {
    if (!detail || detail.owner !== history) return;
    const result = { ...data };
    for (const [metric, rows] of detail.rows)
      if (data[metric]) result[metric] = formatHistory(rows, units);
    return result;
  }, [data, detail, history, units]);
  const covered =
    !!zoom && !!refined && !!detail && detail.range.from <= zoom.from && detail.range.to >= zoom.to;
  const selected = covered ? refined : data;
  // A sparse reply at the exact requested resolution is authoritative.
  const exact = covered && detail.range.from === zoom.from && detail.range.to === zoom.to;
  const request =
    zoom && completed === zoom && history && !exact && needsDetail(selected, zoom) ? zoom : null;
  useEffect(() => {
    if (!request || !history) return;
    const lease = history.cache.acquire({
      boardId: history.boardId,
      propNames: history.properties,
      tsFrom: request.from,
      tsUntil: request.to,
      limit: config.api.queryLimit,
    });
    let current = true;
    void lease.promise.then(
      (rows) => {
        if (current) setDetail({ owner: history, range: request, rows });
      },
      () => {
        /* Keep original points and explicit reload available. */
      },
    );
    return () => {
      current = false;
      lease.release();
    };
  }, [history, request]);
  return { selected, finish };
}
