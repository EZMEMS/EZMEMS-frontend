import { useRef, useState, useLayoutEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  downloadRecording,
  downloadTelemetry,
  type Transfer,
  type RangeQuery,
} from "../../svc/telemetryMgmt";
function localDate(ms: number) {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${String(d.getFullYear()).padStart(4, "0")}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}
export default function useTelemetryDownloader() {
  const auth = useAuth();
  const pending = useRef<AbortController | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [status, setStatus] = useState<"success" | "failure" | "aborted" | "loading" | null>(null);
  const [percent, progress] = useState<number>();
  useLayoutEffect(
    () => () => {
      pending.current?.abort();
      pending.current = null;
      window.clearTimeout(timer.current);
    },
    [auth],
  );
  function finish(state: "aborted" | "success" | "failure") {
    pending.current = null;
    setStatus(state);
    if (state !== "failure") timer.current = window.setTimeout(() => setStatus(null), 2750);
  }
  async function run(save: (token: string, transfer: Transfer) => Promise<void>) {
    if (pending.current) return;
    window.clearTimeout(timer.current);
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    setStatus("loading");
    progress(undefined);
    try {
      const token = await auth.getAccessTokenSilently(signal);
      signal.throwIfAborted();
      await save(token, {
        signal,
        progress: (value) => {
          if (!signal.aborted) progress(value);
        },
      });
      if (!signal.aborted) finish("success");
    } catch {
      if (!signal.aborted) finish("failure");
    }
  }
  return {
    status,
    percent,
    isDownloading: status === "loading",
    stopDownload() {
      if (!pending.current) return;
      pending.current.abort();
      finish("aborted");
    },
    downloadTelemetry: (range: RangeQuery) =>
      run((token, transfer) =>
        downloadTelemetry(
          range,
          token,
          "telemetry_" +
            range.boardId +
            "_from_" +
            localDate(range.tsFrom) +
            "_to_" +
            localDate(range.tsUntil) +
            ".xlsx",
          transfer,
        ),
      ),
    downloadRecording: (id: number | string, name: string) =>
      run((token, transfer) => downloadRecording(id, token, name + ".zip", transfer)),
  };
}
