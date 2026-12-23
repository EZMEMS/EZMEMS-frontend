import { vi } from "vitest";

export class MockSocket {
  readyState = 0;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  onerror: (() => void) | null = null;
  sent: string[] = [];
  send(data: string) {
    this.sent.push(data);
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  close() {
    this.readyState = 3;
  }
  disconnect(code = 1006) {
    this.close();
    this.onclose?.({ code });
  }
  receive(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }
  get handlers() {
    return [this.onmessage, this.onopen, this.onerror, this.onclose].filter(Boolean).length;
  }
}
export function mockSockets() {
  const sockets: MockSocket[] = [];
  const paths: string[] = [];
  const channels = { live: [] as MockSocket[], connectivity: [] as MockSocket[] };
  vi.stubGlobal(
    "WebSocket",
    class extends MockSocket {
      constructor(address: string) {
        super();
        const url = new URL(address, location.href);
        if (!url.searchParams.has("token")) throw Error("Missing authorization");
        paths.push(url.pathname);
        sockets.push(this);
        channels[url.pathname.includes("/connectivity/") ? "connectivity" : "live"].push(this);
      }
    },
  );
  return { sockets, paths, ...channels };
}
