import type { Recording } from "../svc/metadata";
export function localTime(value: number) {
  const date = new Date(value);
  return new Date(value - date.getTimezoneOffset() * 60000).toISOString().slice(0, 23);
}
export function display(value: number) {
  const iso = localTime(value);
  return iso.slice(0, 10).split("-").reverse().join("-") + " " + iso.slice(11, 19);
}
export function interval(r: Recording, b: Recording["boards"][number]) {
  const end = b.stoppedAt === undefined ? r.stoppedAt : b.stoppedAt;
  return { from: Date.parse(b.startedAt ?? r.startedAt), to: end ? Date.parse(end) : null };
}
export function activeBoards(r: Recording) {
  return r.boards.filter((b) => interval(r, b).to === null).map((b) => b.boardId);
}
export function inside(time: number, from: string, to: string) {
  if (!Number.isFinite(time)) return false;
  const day = localTime(time).slice(0, 10);
  return (!from || day >= from) && (!to || day <= to);
}
