export const boardId = "00000123",
  epoch = 1800000000000;
export function row(p, i, UT64) {
  const v = (i % 97) / 10 + 1;
  const r = { BOARD_ID: boardId, UT64, ts: UT64 + 8, propNames: [p], [p]: v };
  if (p === "PRS" || p === "FLW") r[p + "_MEAN"] = v;
  if (p === "ACC") r.ACC_X = v;
  if (p === "ABS" || p === "T90") {
    delete r[p];
    r[Math.floor((UT64 - epoch) / 90000) % 2 ? 415 : 445] = v;
  }
  if (p === "UV") r["UV-A ABS"] = v;
  return r;
}
export function frame(i, hz) {
  const time = epoch + Math.floor((i * 1000) / hz);
  const slot = i % (hz * 6);
  const p =
    slot === 0
      ? "ABS"
      : slot === hz
        ? "T90"
        : slot === hz * 2
          ? "UV"
          : ["TEMP", "PRS", "FLW", "EC", "PH", "ACC", "T90IR", "TDIR"][i % 8];
  const r = row(p, i, time);
  if (p === "TEMP" && i % 16 === 0) {
    r.propNames.push("TDBK");
    r.TDBK = i % 7;
  }
  return r;
}
export function history(names, n, from = epoch - 1800000, to = epoch, partial = false) {
  return Object.fromEntries(
    names.map((p) => [
      p,
      Array.from({ length: n }, (_, i) => {
        const r = row(p, i, from + Math.floor(((to - from) * i) / n / (partial ? 6 : 1)));
        if (partial && i % 20 === 3) r[p] = null;
        return r;
      }),
    ]),
  );
}
export function stats(values) {
  const a = [...values].sort((x, y) => x - y);
  return [0.5, 0.95, 1].map((q) => +a[Math.ceil(q * a.length) - 1]?.toFixed(5));
}
