import { useEffect, useRef, useState } from "react";
import { downloadTelemetry as download, type RangeQuery } from "../../svc/telemetryMgmt";
import { allTelemetry } from "../telemetryProperties";
function localDate(ms: number) {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${String(d.getFullYear()).padStart(4, "0")}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}
export default function useTelemetryDownloader(extension = "xlsx", typeName = "telemetry") {
  const [status, setStatus] = useState<"success" | "failure" | "aborted" | null>(null);
  const [isDownloading, setDownloading] = useState(false);
  const generation = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    const active = generation;
    return () => {
      active.current++;
      window.clearTimeout(timer.current);
    };
  }, []);
  function finish(value: "success" | "aborted") {
    window.clearTimeout(timer.current);
    setStatus(value);
    timer.current = window.setTimeout(() => {
      setStatus(null);
      setDownloading(false);
    }, 2750);
  }
  // Q09: stop changes presentation only. The original service still saves the blob.
  function stopDownload() {
    generation.current++;
    setDownloading(false);
    finish("aborted");
  }
  async function downloadTelemetry({
    accessToken,
    ...range
  }: RangeQuery & { accessToken: string }) {
    const id = ++generation.current;
    window.clearTimeout(timer.current);
    setDownloading(true);
    setStatus(null);
    const name = `${typeName}_${range.boardId}_from_${localDate(range.tsFrom)}_to_${localDate(range.tsUntil)}.${extension}`;
    try {
      await download({ ...range, propNames: allTelemetry, limit: 500000 }, accessToken, name);
      if (id === generation.current) finish("success");
    } catch {
      if (id === generation.current) setStatus("failure");
    }
  }
  return { isDownloading, status, downloadTelemetry, stopDownload };
}
