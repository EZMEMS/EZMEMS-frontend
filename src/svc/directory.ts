import { boardApi, type Station } from "./boardApi";
import { placeApi, type PlaceId } from "./placeApi";
import { generalSvc } from "./general";
import { buildTree, type PlaceNode } from "../utils/hierarchy";
import { record } from "../utils/telemetryRows";

export async function readDirectory(token: string, signal: AbortSignal) {
  const [places, stations] = await Promise.all([
    placeApi.list(token, signal),
    boardApi.list(token, signal),
  ]);
  signal.throwIfAborted();
  return buildTree(places, stations);
}

// References into the validated tree, children before parents for empty-leaf deletion.
export function subtree(node: PlaceNode) {
  const places: PlaceNode[] = [];
  const stations: Station[] = [];
  function visit(place: PlaceNode) {
    for (const child of place.children) {
      if ("children" in child) visit(child);
      else stations.push(child);
    }
    places.push(place);
  }
  visit(node);
  return { places, stations };
}

export type DirectoryChange =
  | { kind: "assign"; station: Station; target: PlaceNode | null }
  | { kind: "create"; target: PlaceNode; name: string; description: string }
  | { kind: "edit"; place: PlaceNode; target: PlaceNode; name: string; description: string }
  | { kind: "delete"; place: PlaceNode };

function requireMatch(condition: boolean): asserts condition {
  if (!condition) throw new Error("Directory changed or operation unconfirmed");
}
function key(id: PlaceId | null) {
  return id === null ? null : String(id);
}

export async function changeDirectory(
  root: PlaceNode,
  change: DirectoryChange,
  token: string,
  signal: AbortSignal,
) {
  const { places, stations } = subtree(root);
  const expectedPlaces = new Map(places.map((p) => [String(p.id), p]));
  const expectedStations = new Map(stations.map((s) => [s.id, s.placeId]));
  async function verify(creation?: Extract<DirectoryChange, { kind: "create" }>) {
    const current = await readDirectory(token, signal);
    const snapshot = subtree(current);
    requireMatch(snapshot.stations.length === expectedStations.size);
    for (const s of snapshot.stations) {
      const assignment = expectedStations.get(s.id);
      requireMatch(assignment !== undefined && key(assignment) === key(s.placeId));
    }
    requireMatch(snapshot.places.length === expectedPlaces.size + Number(!!creation));
    let additions = 0;
    for (const p of snapshot.places) {
      const before = expectedPlaces.get(String(p.id));
      if (!before) {
        additions++;
        requireMatch(
          !!creation &&
            key(p.parentPlaceId) === key(creation.target.id) &&
            p.name === creation.name &&
            (p.description ?? "") === creation.description,
        );
      } else {
        requireMatch(
          p.name === before.name &&
            key(p.parentPlaceId) === key(before.parentPlaceId) &&
            (p.description ?? "") === (before.description ?? ""),
        );
      }
    }
    requireMatch(additions === Number(!!creation));
    return current;
  }

  async function write(
    operation: "assignBoardToAsset" | "addAsset" | "editAsset" | "deleteAsset",
    args: object,
  ) {
    signal.throwIfAborted();
    const result = await generalSvc.postSvc(args, token, `/api/admin/${operation}`, signal);
    requireMatch(
      result !== false &&
        !(record(result) && (result.error || result.success === false || result.ok === false)),
    );
  }
  async function assign(s: Station, assetId: PlaceId | null) {
    await write("assignBoardToAsset", { boardId: s.id, assetId });
    expectedStations.set(s.id, assetId);
    return verify();
  }

  if ("place" in change) requireMatch(change.place !== root && places.includes(change.place));
  if ("target" in change && change.target) requireMatch(places.includes(change.target));
  // Never act on stale drag data or a confirmation from an older directory.
  let current = await verify();
  if (change.kind === "assign") {
    const target = change.target?.id ?? null;
    requireMatch(stations.includes(change.station) && key(change.station.placeId) !== key(target));
    return assign(change.station, target);
  }
  if (change.kind === "delete") {
    const affected = subtree(change.place);
    for (const station of affected.stations) current = await assign(station, null);
    for (const place of affected.places) {
      const leaf = subtree(current).places.find((p) => key(p.id) === key(place.id));
      requireMatch(!!leaf && leaf !== current && leaf.children.length === 0);
      await write("deleteAsset", { assetId: leaf.id });
      expectedPlaces.delete(String(leaf.id));
      current = await verify();
    }
    return current;
  }
  const { name, description, target } = change;
  requireMatch(!!name.trim());
  const fields = { assetName: name, description, parentId: target.id };
  if (change.kind === "create") {
    await write("addAsset", fields);
    return verify(change);
  }
  const { place } = change;
  requireMatch(!subtree(place).places.includes(target));
  await write("editAsset", { ...fields, assetId: place.id });
  expectedPlaces.set(String(place.id), { ...place, name, description, parentPlaceId: target.id });
  return verify();
}
