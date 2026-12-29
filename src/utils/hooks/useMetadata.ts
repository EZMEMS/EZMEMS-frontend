import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import type { RequestContext } from "../../svc/metadata";

// Mount per device/resource. A failed write may have committed, so reconcile before another attempt.
export function useMetadata<T>(load: (ctx: RequestContext) => Promise<T>, enabled = true) {
  const auth = useAuth();
  const current = useRef<AbortController | null>(null);
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    current.current = controller;
    const signal = controller.signal;
    auth
      .getAccessTokenSilently(signal)
      .then((token) => {
        signal.throwIfAborted();
        return load({ token, signal });
      })
      .then((value) => {
        if (!signal.aborted) setData(value);
      })
      .catch(() => {
        if (!signal.aborted) {
          setData(undefined);
          setError("Unable to refresh. Check saved changes before retrying.");
        }
      })
      .finally(() => {
        if (!signal.aborted) {
          current.current = null;
          setBusy(false);
        }
      });
    return () => {
      controller.abort();
      current.current?.abort();
    };
  }, [auth, load, revision, enabled]);
  function refresh() {
    if (current.current) return;
    setBusy(true);
    setError("");
    setRevision((n) => n + 1);
  }
  async function save<R>(write: (ctx: RequestContext) => Promise<R>, done: (result: R) => void) {
    if (current.current || busy || !data) return;
    const controller = new AbortController();
    current.current = controller;
    const signal = controller.signal;
    setBusy(true);
    setError("");
    try {
      const token = await auth.getAccessTokenSilently(signal);
      signal.throwIfAborted();
      const result = await write({ token, signal });
      if (!signal.aborted) done(result);
    } catch {
      if (!signal.aborted) setError("Save failed. Check for partial changes before retrying.");
    } finally {
      if (!signal.aborted) setRevision((n) => n + 1);
    }
  }
  return { data, error, busy, save, refresh, revision };
}
