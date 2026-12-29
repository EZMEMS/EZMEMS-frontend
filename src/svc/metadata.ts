import { generalSvc, ApiError } from "./general";

export type Id = string | number;
export interface Child {
  id: Id;
  name: string;
}
export interface Label extends Child {
  color: string;
  subLabels?: Child[];
}
export interface Interval {
  startedAt?: string;
  stoppedAt?: string | null;
}
export interface Recording extends Interval, Child {
  startedAt: string;
  description?: string;
  boards: (Interval & { boardId: string })[];
  boardId?: string;
  label?: {
    label?: Child & { color: string };
    sublabel?: Child;
    labelId: Id;
    sublabelId?: Id | null;
    name?: string;
    color?: string;
  } | null;
}
export interface RequestContext {
  token: string;
  signal: AbortSignal;
}
export async function post(
  { token, signal }: RequestContext,
  path: `/api/${string}`,
  body: object,
) {
  signal.throwIfAborted();
  const data = await generalSvc.postSvc(body, token, path, signal);
  if (
    data === false ||
    (data &&
      typeof data === "object" &&
      (("error" in data && data.error) || ("success" in data && data.success === false)))
  )
    throw new ApiError("invalid-response");
  return data;
}
function list<T>(data: unknown): T[] {
  if (
    !Array.isArray(data) ||
    !data.every((row) => row && row.id != null && typeof row.name === "string")
  )
    throw new ApiError("invalid-response");
  return data;
}
export async function catalog({ token, signal }: RequestContext) {
  const [labels, records] = await Promise.all(
    ["/api/labels/getLabels", "/api/recordings/getRecordings"].map((path) =>
      generalSvc.getSvc(token, path as `/api/${string}`, signal),
    ),
  );
  const recordings = list<Recording>(records);
  if (!recordings.every((r) => Array.isArray(r.boards))) throw new ApiError("invalid-response");
  return { labels: list<Label>(labels), recordings };
}
export function deleteLabel(ctx: RequestContext, id: Id) {
  return post(ctx, "/api/labels/deleteLabel", { id });
}

export interface Draft {
  name: string;
  color: string;
  subLabels: { name: string; id?: Id }[];
}
export async function saveLabel(ctx: RequestContext, original: Label | undefined, draft: Draft) {
  const { name, color, subLabels } = draft;
  let id = original?.id;
  if (id === undefined) {
    const result = await post(ctx, "/api/labels/addLabel", { name, color });
    if (
      !result ||
      typeof result !== "object" ||
      !("id" in result) ||
      (typeof result.id !== "number" && typeof result.id !== "string")
    )
      throw new ApiError("invalid-response");
    id = result.id;
  } else if (name !== original?.name || color !== original.color)
    await post(ctx, "/api/labels/updateLabel", { id, name, color });
  const previous = original?.subLabels ?? [];
  for (const sub of subLabels) {
    if (sub.id === undefined)
      await post(ctx, "/api/labels/addSubLabel", { label_id: id, name: sub.name });
    else if (previous.find((c) => c.id === sub.id)?.name !== sub.name)
      await post(ctx, "/api/labels/updateLabel", { label_id: sub.id, name: sub.name });
  }
  for (const child of previous)
    if (!subLabels.some((c) => c.id === child.id))
      await post(ctx, "/api/labels/deleteSubLabel", { id: child.id });
  return id;
}
