import type { Place } from "../svc/placeApi";
import type { Station } from "../svc/boardApi";
import type { BoardInfo } from "../svc/socketSession";

export interface PlaceNode extends Place {
  children: (PlaceNode | Station)[];
}

// Build in isolation. Only publish after the full directory and all joins validate.
export function buildTree(places: Place[], stations: Station[]): PlaceNode {
  const nodes = new Map<string, PlaceNode>();
  for (const place of places) {
    const key = String(place.id);
    if (nodes.has(key)) throw new Error("Duplicate Place");
    nodes.set(key, { ...place, children: [] });
  }
  let root: PlaceNode | undefined;
  for (const node of nodes.values()) {
    if (node.parentPlaceId === null) {
      if (root) throw new Error("Multiple root Places");
      root = node;
    } else {
      const parent = nodes.get(String(node.parentPlaceId));
      if (!parent) throw new Error("Missing parent Place");
      parent.children.push(node);
    }
  }
  if (!root) throw new Error("Missing root Place");
  // Each non-root has exactly one parent. Disconnected components contain a cycle.
  const pending = [root];
  let visited = 0;
  while (pending.length) {
    const node = pending.pop()!;
    visited++;
    for (const child of node.children) if ("children" in child) pending.push(child);
  }
  if (visited !== nodes.size) throw new Error("Circular Place hierarchy");

  const unassigned: Station[] = [];
  for (const station of stations) {
    if (station.placeId === null) unassigned.push(station);
    else {
      const place = nodes.get(String(station.placeId));
      if (!place) throw new Error("Unknown station Place");
      place.children.push(station);
    }
  }
  root.children.push(...unassigned);
  return root;
}
export const labels = {
  CONNECTED: "Connected",
  OUTSERTED: "Not inserted",
  UNCONNECTED: "Not connected",
  ERROR: "Error",
} as const;
export type Status = keyof typeof labels;
export function statusOf(info: BoardInfo | undefined): Status | undefined {
  if (!info) return;
  if (!info.fresh) return "UNCONNECTED";
  if (info.wire.SENSOR_ID === null) return;
  return info.sensorConnected ? "CONNECTED" : "OUTSERTED";
}
export function sensorName(id: unknown) {
  return typeof id === "number" && id > 0 && id !== 0xffffffff
    ? id.toString(16).toUpperCase().padStart(8, "0")
    : "No sensor found";
}
export function indicators(
  root: PlaceNode,
  boards: ReadonlyMap<string, BoardInfo> | null,
  needle = "",
  discovered: readonly { id: string }[] = [],
) {
  const counts = new Map<PlaceNode, Partial<Record<Status, number>>>();
  function visit(node: PlaceNode) {
    const total: Partial<Record<Status, number>> = {};
    for (const child of node === root ? [...node.children, ...discovered] : node.children) {
      if ("children" in child) {
        const sub = visit(child);
        for (const key of Object.keys(sub) as Status[]) total[key] = (total[key] ?? 0) + sub[key]!;
      } else {
        if (!child.id.toLowerCase().includes(needle)) continue;
        const status = statusOf(boards?.get(child.id));
        if (status) total[status] = (total[status] ?? 0) + 1;
      }
    }
    counts.set(node, total);
    return total;
  }
  visit(root);
  return counts;
}
