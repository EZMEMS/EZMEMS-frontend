import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import process from "node:process";
import console from "node:console";

const { fetch, WebSocket, AbortSignal } = globalThis;
const mode = process.argv[2] ?? "self";
const paths = ["/api/telemetry/live/test", "/api/telemetry/connectivity/test", "/ws/test"];
function fixture() {
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "public, max-age=3600");
    if (req.method !== "POST" || req.url !== "/api/check?sample=1") {
      res.writeHead(404).end();
      return;
    }
    let body = "";
    for await (const chunk of req) body += chunk;
    res.end(body === "probe" ? "ok" : "bad");
  });
  server.on("upgrade", (req, socket) => {
    if (!paths.includes(req.url) || req.headers.upgrade?.toLowerCase() !== "websocket")
      return socket.destroy();
    const accept = createHash("sha1")
      .update(req.headers["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")
      .digest("base64");
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " +
        accept +
        "\r\n\r\n",
    );
    socket.end(new Uint8Array([0x81, 2, 111, 107, 0x88, 0]));
  });
  return server;
}

async function probe(origin, proxy) {
  const request = (path, init) =>
    fetch(origin + path, { ...init, redirect: "error", signal: AbortSignal.timeout(5000) });
  const reply = await request("/api/check?sample=1", { method: "POST", body: "probe" });
  assert.equal(reply.status, 200);
  assert.equal(await reply.text(), "ok");
  const missing = await request("/api/missing");
  assert.equal(missing.status, 404);
  for (const path of paths) {
    const socket = new WebSocket(origin.replace("http:", "ws:") + path);
    try {
      const [message] = await once(socket, "message", { signal: AbortSignal.timeout(5000) });
      assert.equal(message.data, "ok");
    } finally {
      socket.close();
    }
  }
  if (!proxy) return;
  for (const response of [reply, missing])
    assert.equal(response.headers.get("cache-control"), "no-store");
  const root = await request("/");
  assert.equal(root.status, 200);
  assert.equal(root.headers.get("cache-control"), "no-cache");
  const html = await root.text();
  assert.equal(await (await request("/fallback")).text(), html);
  const entry = html.match(/src="(\/assets\/index-[\w-]+\.js)"/)?.[1];
  assert.ok(entry);
  const script = await request(entry);
  assert.equal(script.status, 200);
  assert.match(script.headers.get("cache-control"), /immutable/);
  assert.match(script.headers.get("content-type"), /javascript/);
  const model = await request("/models/WMS_Multisensor_Aligned_Colored_m-1.glb");
  assert.equal(model.headers.get("content-type"), "model/gltf-binary");
  assert.equal(new DataView(await model.arrayBuffer()).getUint32(0), 0x676c5446);
  for (const path of ["/assets/missing.js", "/models/missing.glb"])
    assert.equal((await request(path)).status, 404);
}

if (mode === "server") {
  fixture().listen(3000, "0.0.0.0");
} else if (mode === "check") {
  for (let i = 0; i < 30; i++) {
    if (
      await fetch("http://frontend/", { signal: AbortSignal.timeout(1000) }).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await wait(500);
  }
  await probe("http://frontend", true);
  console.log("Nginx static, API and upgrade checks passed");
} else {
  assert.equal(mode, "self");
  const server = fixture().listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    await probe("http://127.0.0.1:" + server.address().port, false);
    console.log("Loopback HTTP and WebSocket fixture passed");
  } finally {
    server.close();
    server.closeAllConnections();
  }
}
