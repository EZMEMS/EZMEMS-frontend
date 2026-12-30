import { generalSvc, ApiError, failedResponse } from "./general";
import { record } from "../utils/telemetryRows";

export type Id = string | number;
export function validId(value: unknown): value is Id {
  return typeof value === "string" ? !!value.trim() : Number.isSafeInteger(value);
}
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
  signal.throwIfAborted();
  if (
    failedResponse(data) ||
    (path === "/api/markers/getMarkers" ? !Array.isArray(data) : data !== true && !record(data))
  )
    throw new ApiError("invalid-response");
  return data;
}
function list<T>(data: unknown): T[] {
  if (
    !Array.isArray(data) ||
    !data.every((row) => row && validId(row.id) && typeof row.name === "string")
  )
    throw new ApiError("invalid-response");
  return data;
}
export async function catalog({ token, signal }: RequestContext) {
  const [rawLabels, records] = await Promise.all([
    generalSvc.getSvc(token, "/api/labels/getLabels", signal),
    generalSvc.getSvc(token, "/api/recordings/getRecordings", signal),
  ]);
  const labels = list<Label>(rawLabels);
  for (const label of labels) {
    if (typeof label.color !== "string") throw new ApiError("invalid-response");
    if (label.subLabels != null) list<Child>(label.subLabels);
  }
  const recordings = list<Recording>(records);
  for (const recording of recordings) {
    const { label, description, startedAt, boards, boardId } = recording;
    if (
      typeof startedAt !== "string" ||
      (description != null && typeof description !== "string") ||
      (boardId != null && (typeof boardId !== "string" || !boardId.trim())) ||
      !Array.isArray(boards) ||
      !boards.every((board) => board && typeof board.boardId === "string" && board.boardId.trim())
    )
      throw new ApiError("invalid-response");
    if (label != null) {
      if (
        !record(label) ||
        (label.labelId != null && !validId(label.labelId)) ||
        (label.sublabelId != null && !validId(label.sublabelId))
      )
        throw new ApiError("invalid-response");
      for (const item of [label, label.label, label.sublabel]) {
        if (
          item != null &&
          (!record(item) ||
            (item.name != null && typeof item.name !== "string") ||
            ("color" in item && item.color != null && typeof item.color !== "string"))
        )
          throw new ApiError("invalid-response");
      }
    }
    for (const item of [recording, ...boards]) {
      if (
        (item.startedAt != null &&
          (typeof item.startedAt !== "string" || !Number.isFinite(Date.parse(item.startedAt)))) ||
        (item.stoppedAt != null &&
          (typeof item.stoppedAt !== "string" || !Number.isFinite(Date.parse(item.stoppedAt))))
      )
        throw new ApiError("invalid-response");
    }
  }
  return { labels, recordings };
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
    if (!result || typeof result !== "object" || !("id" in result) || !validId(result.id))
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
