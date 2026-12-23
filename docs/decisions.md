# Decision record

## Fixed by assignment

- D01 Preserve the UX, behavior, naming, architecture and services. Hash routing stays. Brand selection moves out of paths. Default and Renolit are independent of NTU/ABS, controllers and deployment.
- D02 Strict TypeScript, React, Router, Vite, npm, Windows 11/Chrome, Vitest, RTL, Playwright and root-hosted Docker/Nginx. Verify compatible stable versions during implementation.
- D03 Single-user on-premises. Replaceable allow-all auth and authorization with existing session and placeholder semantics. No login.
- D04 Reference always read-only. Initial assignment offline and documentation only. Later side effects and hardware follow [AGENTS](../AGENTS.md).
- D05 Current implementation is the parity baseline. Preserve uncertain paths. Record suspected defects before changing behavior.

## Additional requirements confirmed 2026-12-23

- D06 Preserve intended behavior and simplify internals with evidence of equivalence. Track uncertain patches and measure suspected overhead. See [debt register](source-inventory.md#technical-debt-register).
- D07 Select variant-only features at build time wherever practical. One shared application retains dynamic hardware, data and user decisions. Brand and controller remain independent.
- D08 Actual property identifiers govern interpretation, buffering, grouping, calculations and requests. Retire schema selectors. Keep confirmed or pending compatibility fields confined to the exact transport operation. Equal measurement types do not identify a physical sensor.
- D09 Preserve both clocks with explicit semantic names, wire fidelity and operation-specific use. Verify units, precision and representation before conversion. Never synthesize a missing clock from the other. [Domain knowledge](domain-knowledge.md) records authority and limits.

## Follow-up decisions • 2026-12-23

- D10 Ignore legacy tests. Write new coverage later from confirmed behavior.
- D11 Use [property defaults](averaging-defaults.json) and sparse browser preferences. Parameterize hardcoded timing, retention and display rules. [Storage design](architecture.md#parameter-specific-averaging) records inferred choices.
- D12 Fix incomplete WebSocket handling, including reconnection, cleanup and subscription restoration.
- D13 Exclude NTU-only commands from ABS, including priming callbacks. Defer spectrum offsets until the reference work is ready. Review via Sync reference before porting.
- D14 Unreachable devices retain historical access without device controls. This concerns connectivity independently of dormant screens.

## Proposed for implementation

- P01 Retain reducer/context, service modules, existing styling and chart approach. Use a typed build profile and explicit import map. See [architecture](architecture.md).
- P02 Characterize raw telemetry, ordering, conversions and transport envelopes before UI work. Track independent parity for each build, using simulated hardware states.
- P03 Keep direct-only routes in scope assessment. Resolve [questions](pending-questions.md) before excluding or exposing functionality. No decision yet on old links, numeric corrections or dormant controls.
