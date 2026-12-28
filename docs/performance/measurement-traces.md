# Seven measurement traces

[Inventory](transformation-inventory.md) · Static evaluations of synthetic, reduced inputs, not recordings or executed tests. Each example starts with a matching board and empty streams unless stated. T = 1700000000000 ms. In examples `+x` is an offset from T, not a duration stored on the wire. Braces show selected fields, ellipses omit unrelated keys.

## Common live envelope

```text
w0 = {BOARD_ID:"B1", propNames:["FLW"], UT64:T,     ts:T+82,  ...}
w1 = {BOARD_ID:"B1", propNames:["FLW"], UT64:T+100, ts:T+173, ...}
L030 → {propName:"FLW", ...w0, BOARD_ID:"B1"}         new top-level object
D059 → {boardId:"B1", property:"FLW", wire:w0,
        deviceTimestamp:T, serverReceivedTimestamp:T+82}    shared wire
```

At the default 30 s period, the interval is 30 ms, below 100 ms buffering. The second arrival reaches the minimum span. Reference pending order is [w1 copy, w0 copy], destination [sample0, sample1]. Both display chronologically, timestamp derived from UT64. Receipt times remain attached to their own observations. B–F use this two-arrival pattern with the indicated names and newest values. A uses a longer window to expose averaging.

## A · Flow with all independent fields

Set period to 300 s and w1 times to UT64=T+300, ts=T+390. Use mL/min. Two samples now close a 300 ms mean batch.

| Field | w0 | w1 | Base mean | Display key and converted number |
|---|---:|---:|---:|---|
| FLW | 1 | 3 | 2 | FLW_ORIGINAL 2000 |
| FLW_MEAN | 2 | 4 | 3 | FLW 3000 |
| FLW_COMP | 5 | 7 | 6 | FLW_COMP 6000 |
| FLW_MIN | −1 | 1 | 0 | FLW_MIN 0 |
| FLW_MAX | 4 | 8 | 6 | FLW_MAX 6000 |
| FLW_UNFILTERED | 3 | 5 | 4 | FLW_UNFILTERED 4000 |
| FLW_FRQ | 1 | 3 | 2 | FLW_FRQ 2000 |

- **L036–048.** With string indicator D on w1, the clone retains D. Numeric UT64 becomes T+150 and ts becomes T+236. The watermark and batch update time remain T+300. The stored singleton has `FLW:2, FLW_MEAN:3, FLW_COMP:6`. Its formatted copy has `timestamp:T+150, UT64:T+150, ts:T+236, FLW:3000, FLW_ORIGINAL:2000`. The two original rows do not remain in that stream. A numeric indicator would also enter the numeric reduction.
- **D024, D067–068, D079–081.** Raw windows keep both wrappers. One Display holds `{contributors:[sample0,sample1], measurements:{FLW:2, FLW_MEAN:3,...}, point:{sample:sample1,timestamp:T+300,values:{FLW:3000,...}}}`. Receipt remains T+390 via sample1. Neither clock enters measurements. The indicator is copied from w1.
- **Consumption.** Both tiles display 3000 mL/min and Frq 2000.000 Hz. This is the observed scaling question Q17. The raw or compensated value never replaces a missing mean. The grid line uses the projected main field. Reference single charts also plot min, max and unfiltered. Reference alert toast uses payload[prop], which can be raw flow rather than the tile value.

## B · Pressure

Newest wire `{PRS:1010, PRS_MEAN:1000, PRS_MIN:980, PRS_MAX:1050, PRS_UNFILTERED:1005, PRS_FRQ:25, PRS_INDICATOR:7}`. With Bar selected, L047 and D081 produce `{PRS_ORIGINAL:1.01, PRS:1, PRS_MIN:0.98, PRS_MAX:1.05, PRS_UNFILTERED:1.005, PRS_FRQ:0.025, PRS_INDICATOR:7}`. These are flat point fields in L and nested values in D. The main tile prints 1.000 Bar. An absent PRS_MEAN leaves the primary blank even when PRS exists. UT64=T+100 and ts=T+173 survive independently. Changing to mBar projects again from base values, not from the string 1.000. Reference detail tooltip and extra traces use different subsets of the same point.

## C · Temperature and a bucket boundary

The 30 s setting uses 32 buckets of 937.5 ms. Let Z = 937.5 × ceil(T/937.5), exactly aligned. Take device coordinates Z−1, Z, Z+99 with receipts T+3000, T+3100, T+3200 and values 0, 20, 21 °C. The third arrival closes the first batch at span 100 ms.

L049 produces chronological TMP values, D081 TEMP values. In °F these are 32, 68, 69.8. L084 reverse-copies and keeps the first encountered per floor index. D109 walks forward and overwrites the last reference within the same index. Both select Z−1 and Z+99. The observation at Z remains in the underlying stream. The grid shows 69.8 °F, the compact tile reads the unbucketed tail, and neither uses receipt time as a bucket key. Zero is finite. For negative °C the numeric reading survives while the bar geometry can have zero height.

## D · One multi-property message

```text
w1 = {BOARD_ID:"B1", propNames:["EC","PH","TEMP","ACC"],
      UT64:T+100, ts:T+173, EC:0, PH:7.125, TEMP:21,
      ACC_X:1, ACC_Y:0, ACC_Z:-1}
```

With matching w0 and all windows ready, L030 creates four full shallow row copies sharing the names array. Four pushes can issue four actions and four passes over stored and formatted streams. D059 creates four wrappers referencing w1 and D075 performs four appends, each possibly pruning all streams, then one state identity check. Without w0 the first frame would usually only enter pending storage.

| Property | L projected fields | D Point.values | Consumer |
|---|---|---|---|
| EC | EC 0 | EC 0 | 0.00 mS/cm |
| PH | PH 7.125 | PH 7.125 | 7.13 pH after half-expand |
| TEMP | TMP 21 | TEMP 21 | 21.0 °C |
| ACC | ACC_X 1, ACC_Y 0, ACC_Z −1 | same axes | L174 reads raw ACC head, D stores without model |

Each projected observation has timestamp T+100. Each L point copies ts=T+173. Each D sample refers to that same receipt. An extra numeric field is carried in the wire, but does not define another stream. A repeated name is removed by D's Set. Legacy attempts another push, subject to pending and stored ordering checks. ACC is outside the composite tab parameter list.

## E · NTU optical scalar

`propNames:["T90IR"], T90IR:12.59` becomes a T90IR stream with a TURB1 value of 12.59, via L002/L049 or D001/D081. The label is Turbidity 90°, 880 NM. L079 and D106 truncate to 12.5 NTU. Time remains T+100 with receipt T+173. The reference turb90 group pairs it with an independent T90VS stream (465 NM) and separate graph. No T90 channel array is inferred. The destination grouped tab requests those two keys but stops before plotting.

## F · ABS spectrum and asynchronous UV

At T+100 with ts=T+173, `propNames:["ABS"], "415":0.25, "445":0, "480":null` becomes nine ordered entries beginning `[{channel:415,value:0.25},{channel:445,value:0},{channel:480,value:null}]`. Unreported numeric wavelengths become null. At a separate released UV head T+140 with receipt T+260, `"UV-A ABS":0.4` becomes the third UV entry. L048 places UV data under ABS on a UV point. D080 aliases each point's spectrum array to values.ABS.

L118 and L126 can combine the two latest heads into twelve entries despite a 40 ms device-time difference. Segregation creates nine numeric slots at the first timestamp and three UV slots at the second. Channel objects use device time and lose the receipt field. A static exact lookup at T+140 has no numeric observation unless one exists at that coordinate. Gap marking fills only existing missing slots between finite neighbors within 180 s. It never creates new timestamps. D083 annotates eligible channel entries on history formatting, while Phase 7 slots only consume lengths.

**Q01.** UV wire formatting creates ABS entries only. Selecting T90 still requests UV. L122 creates channel slots before testing whether a T90 array exists, so UV times may exist with null readings. List joins may carry an array and equal-time spreads may replace an ABS array with another ABS-valued field. Finite-value sets and the numeric tooltip reject arrays. No verified rule turns these arrays into one scalar.

## G · Overlapping history and a live head

```text
results = {
  TEMP:[{UT64:T+100,ts:T+800,TEMP:90,PH:9},
        {UT64:T,ts:T+50,TEMP:10,PH:6},
        {UT64:T,ts:T+51,TEMP:11}],
  PH:  [{UT64:T,ts:T+75,PH:7,TEMP:88},
        {UT64:T+200,PH:8}]
}
```

Assume a retained unaveraged live TEMP=20 at T+100, receipt T+173, and no other overlapping live data. L058–063 concatenate live first then deduplicate. D060–061 first deduplicate history and D069–071 skip its live collision. Both chronological displays contain TEMP [(T,10,+50),(T+100,20,+173)] and PH [(T,7,+75),(T+200,8,absent)], where the third coordinate is receipt offset. Both preserve the first duplicate at T. Equal device times across properties are independent. Neither uses the stray PH or TEMP field for routing.

For a fresh **static** response without live merge the TEMP at T+100 is 90 with receipt T+800. D089 will not cache this complete response because one TEMP row was removed, although it can display it. L075 records requested coverage. In a separate live case, a pending PH at T+50 with receipt T+115 precedes the PH history head. D070 would publish it unaveraged with both clocks intact. L058 cannot see the private pending queue.

A reference live list with both series yields time union [T,T+100,T+200], pairs [(10,7),(20,7),(20,8)] after carry, assuming all three times fit. A single joined ts at T depends on spread order and cannot preserve both receipts. A carried reading has no independent source-time field in that joined pair. This join is absent from the Phase 7 destination.
