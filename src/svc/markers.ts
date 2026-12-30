import { post, validId, type Id, type RequestContext } from "./metadata";
export interface Marker {
  id: Id;
  name: string;
  color: string;
  description: string;
  ts: number;
}
export async function markers(ctx: RequestContext, boardId: string): Promise<Marker[]> {
  const values = await post(ctx, "/api/markers/getMarkers", { boardId });
  if (!Array.isArray(values)) throw Error("Invalid marker response");
  return values
    .filter((m) => m.boardId === undefined || m.boardId === boardId)
    .map((m) => {
      const ts = typeof m.ts === "string" ? Date.parse(m.ts) : NaN;
      if (
        !Number.isFinite(ts) ||
        !validId(m.id) ||
        typeof (m.name ?? m.title) !== "string" ||
        typeof m.color !== "string"
      )
        throw Error("Invalid marker");
      return {
        id: m.id,
        name: m.name ?? m.title,
        description: typeof m.description === "string" ? m.description : "",
        color: m.color,
        ts,
      };
    });
}
export function persistMarker(
  ctx: RequestContext,
  boardId: string,
  fields: Omit<Marker, "id">,
  markerId?: Id,
) {
  const body = {
    name: fields.name,
    description: fields.description,
    color: fields.color,
    ts: new Date(fields.ts).toISOString(),
  };
  return markerId === undefined
    ? post(ctx, "/api/markers/saveMarker", { ...body, boardId })
    : post(ctx, "/api/markers/editMarker", { ...body, markerId });
}
