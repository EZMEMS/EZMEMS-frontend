import type { Asset, Hierarchy, Station } from "../svc/sensorGroupMgmt";
import type { BoardInfo } from "../svc/socketSession";

export interface Group extends Asset {
  children: (Group | Station)[];
}
export function buildDevicesHierarchy({ assets, stations }: Hierarchy, query: string): Group {
  const root: Group = { id: "TOP_LEVEL", name: "ROOT", children: [] };
  const groups = new Map<string, Group>();
  for (const asset of assets) groups.set(String(asset.id), { ...asset, children: [] });
  const parent = (item: Asset | Station) =>
    (item.parentId && groups.get(String(item.parentId))) || root;
  for (const group of groups.values()) parent(group).children.push(group);
  const unassigned: Station[] = [];
  const needle = query.toLowerCase();
  for (const station of stations) {
    if (!station.id.toLowerCase().includes(needle)) continue;
    if (!station.parentId) unassigned.push(station);
    else parent(station).children.push(station);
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
  if (!info || info.wire.SENSOR_ID === null) return;
  return !info.fresh ? "UNCONNECTED" : info.sensorConnected ? "CONNECTED" : "OUTSERTED";
}
export function sensorName(id: unknown) {
  return typeof id === "number" && id > 0 && id !== 0xffffffff
    ? id.toString(16).toUpperCase().padStart(8, "0")
    : "No sensor found";
}
export function indicators(root: Group, boards: ReadonlyMap<string, BoardInfo> | null) {
  const counts = new Map<Group, Partial<Record<Status, number>>>();
  function visit(group: Group) {
    const total: Partial<Record<Status, number>> = {};
    for (const child of group.children) {
      if ("children" in child) {
        const sub = visit(child);
        for (const key of Object.keys(sub) as Status[]) total[key] = (total[key] ?? 0) + sub[key]!;
      } else {
        const status = statusOf(boards?.get(child.id));
        if (status) total[status] = (total[status] ?? 0) + 1;
      }
    }
    counts.set(group, total);
    return total;
  }
  visit(root);
  return counts;
}
