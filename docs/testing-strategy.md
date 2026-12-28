# Verification strategy

## Safety gates

Initial audit was static only. Later use deterministic local fixtures and a deny-by-default network harness for Vitest, React Testing Library and Playwright. Mock fetch, WebSocket, timers, storage, file pickers, IndexedDB and external tiles before mounting. Fail on unexpected traffic, including retries. Never run source code. Build fixtures from sanitized field shapes and authorized examples. Keep credentials and customer identifiers out of recordings and snapshots.

Later attended read-only backend requests are permitted subject to sandbox limits. Confirm operation semantics first, including session creation, POST reads and socket subscription side effects. Avoid live APIs unattended. Never automate real mutations, including timer-driven commands. A mocked command test only proves client behavior.

## Foundation and future coverage

Ignore the legacy suite. Phase 1 uses fresh Vitest, React Testing Library and Chrome tests for configuration, branding, authentication, API envelopes, session startup and shell navigation. Browser API requests are intercepted. See [commands](../README.md). Extend this coverage as features migrate.

## Required property and clock regressions

Use synthetic data with explicit test units. Maintain separate expectations for observed reference behavior and confirmed target rules. Missing real wire evidence remains a blocked integration check.

- M05–M09 and M11. Send PRS, FLW, TEMP, ACC, PH, T90IR and T90VS independently and interleaved. Include identical timestamps and units on distinct streams, two boards, multiple sensor IDs, reversed order, extra measurements, unknown keys, numeric-only buckets and misleading PSID fields. Vary only PSID and expect identical property results. Verify missing names never infer a schema. Test scalar and plural envelopes separately under Q12.
- M06 and M29. Snapshot query keys, casing and alert read/save/copy payloads, including explicit and nested compatibility fields. Confirm PSID stays out of ordinary telemetry requests, calculations, selectors, charts and dropdowns. Create fresh negative cases later. No live writes.
- M09–M12. Pair increasing device time with decreasing server receipt time, equal device times with distinct receipts and vice versa. Verify preservation of the chosen sample's original pair, per-property duplicate scope, pending batch ordering, reconnect, device reset, quiet channels and late history. Cover zero, missing, invalid, fractional and unsafe integer inputs. No cross-clock fill or silent rounding. Verify the encoding against authoritative examples before adding conversions.
- M10, M14–M21. Include disagreement across 100 ms flush, 90 s and 180 s gap boundaries. Vary receipt times alone and check device-axis positions, point order and gaps. Verify averages keep source times, list joins preserve each property's receipt and spectrum selection distinguishes asynchronous samples. Separate marker ISO alignment and local UI refresh times from telemetry clocks.
- M12, M21, M23 and M30. Compare connectivity with missing or divergent board timestamps, skewed clocks and duplicate boardInfo entries. Assert no mutation of device time. Check query endpoints and opaque download bytes against fixtures. Verify authorized example export timestamps independently. Never infer latency from unsynchronized clocks.
- M03, M08, M28 and M32. Build both production bundles and compare feature registrations and module contents. Replay the same data with alternate controllers and brands. Preserve runtime capability checks, screen order and service behavior. Record before/after fixtures and profiler evidence for each simplification.

Future coverage should include browser override validation, raw versus mean mode, unknown and invalid fields, socket recovery without duplicate subscriptions, and offline board selection with historical queries available and no device commands.

## Coverage matrix

| Layer | Cases and pass criteria |
|---|---|
| Pure functions | Assert exact property/parameter/tab maps, soft flags, epoch handling, invalid values, indicators, precision, conversion constants, board formatting, sentinel and sensor masks. Check immutable history and chronological displays |
| Telemetry replay | Interleave boards, equal timestamps across properties, duplicates, backward time, quiet channels, batch boundaries at 99/100 ms and 100/101 s periods, 90 s history gaps and 180 s spectrum gaps/retention. Compare live overlap, static replacement, unit replay and stale response handling |
| Contracts | Table-drive [API catalog](api-contracts.md). Assert method, encoded query, auth presence without values, omitted args, JSON within JSON, envelope differences, blob name and error paths. Test partial failures with no actual writes |
| Sockets | Fake clock and socket capture UUID initialization, [] polling every 10 s even without directory IDs, complete offline-inclusive snapshots, 120 s expiry, pending open, selection changes, malformed messages, alert priority, snooze expiry, close codes, repeated mounts and cleanup |
| Components | RTL interactions for tree filters, collapse, status, loading, empty, error, static dates, scale persistence, legends, focus, modals, drag/drop confirmations and cancellations. Verify disabled or hidden controls remain so |
| Hardware simulation | Replay each confirmed controller separately across both builds. Include missing sensor, stale board, reconnect, GNSS, firmware, 3D vector and zero cases. Fake 10/30/0/60 second priming stages, abort and board changes. Check eligible commands only, exclude NTU commands in ABS, defer spectrum offsets and cancel on disconnect |
| Browser | Playwright Chrome on Windows 11. Exercise direct hashes, refresh, selection, live → history → live, zoom/brush, marker reposition, recording and downloads, label usage, hierarchy changes and alarm sets with mock services |
| Visual | Cross NTU/ABS × default/Renolit × light/dark. Fix viewport, device scale, locale, timezone, clock, fonts, data, motion and WebGL pose. Compare approved captures of shell, grid, compact, list, scalar/optical tabs, tooltips, settings, dialogs and toasts. Record diffs for review. No automatic baseline replacement |
| Deployment | Build both production variants, inspect public values, root/hash reloads, logo and GLB assets, Nginx fallback, /api and socket upgrades against isolated stubs. Verify localhost and LAN profile construction offline |

## Manual-only cases for the user

Prepare a separate non-default checklist with target, authorized data, expected effects, stop conditions and cleanup. For an approved isolated record, compare before/after for create, edit, assignment, alarm copy, recording start/stop and deletion. Verify dependencies and cascade selection before any delete. Record created IDs privately and restore approved state. Automated CRUD requires separate approval for isolation and cleanup.

Keep identify, offset/zero, priming with water, sensor insertion/removal, power cycles and physical controller operations as disabled placeholders requiring hardware supervision. Never count these as passed. At checkpoints report command, build profile, passed, failed, skipped, blocked, unverified and artifact locations. No parity claim until unresolved differences are reported and accepted.
