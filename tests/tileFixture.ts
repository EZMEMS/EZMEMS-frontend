export const start = Date.UTC(2024, 0, 1, 12);
export function tileFixture() {
  const values = {
    TEMP: 23.58,
    EC: 0,
    PH: 7.125,
    FLW: -99,
    FLW_MEAN: -2.1239,
    FLW_COMP: 18,
    FLW_INDICATOR: "D",
    FLW_MAX: 5,
    FLW_MIN: -4,
    FLW_UNFILTERED: 0,
    FLW_FRQ: 1.2349,
    PRS: 15,
    PRS_MEAN: 1234.56,
    PRS_MAX: 1500,
    PRS_MIN: 1200,
    PRS_UNFILTERED: 1236,
    PRS_FRQ: 7,
    T90IR: 12.59,
    T90VS: 1.43,
    TDBK: -3.56,
    TDIR: 0.28,
    TDVS: 0.012,
    TDUV: 1.131,
    415: 0.4,
    "UV-A ABS": 0.11,
  };
  const rows = Array.from({ length: 31 }, (_, i) => ({
    ...values,
    UT64: start + i * 1000,
    ts: start + 75000 + i,
    ...(i === 30
      ? {}
      : {
          TEMP: 22 + Math.sin(i),
          PRS_MEAN: 1200 + Math.cos(i) * 50,
          FLW_MEAN: Math.sin(i / 2),
          PH: 7 + i / 200,
          EC: i / 30,
          T90IR: i / 2,
          TDVS: i / 100,
        }),
  }));
  return Object.fromEntries(
    [
      "TEMP",
      "PRS",
      "FLW",
      "EC",
      "PH",
      "T90IR",
      "T90VS",
      "TDBK",
      "TDIR",
      "TDVS",
      "TDUV",
      "ABS",
      "T90",
      "UV",
    ].map((k) => [k, rows]),
  );
}
