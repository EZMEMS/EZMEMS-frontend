# EZMEMS frontend migration

## Start here

Read [progress](docs/migration-progress.md), [plan](docs/migration-plan.md), [decisions](docs/decisions.md) and [questions](docs/pending-questions.md). Use the baseline and topic documents for targeted comparisons. Record completed IDs, validations including failures/skips, remaining differences, blockers and next work at each checkpoint. Update decisions and questions as evidence changes. Do not mark work complete on inference alone.

## Boundaries

- Work and write only in `C:\projects\github\EZMEMS-frontend`. Verify location and branch first. Never follow filesystem links outside authorized paths, modify global configuration or external files, disable the sandbox or request unrestricted access. Keep credentials, tokens and secrets out of files, logs, screenshots, fixtures and reports.
- `C:\projects\github\EZMEMS-mgmt-FE-reference` on `rewrite-reference` is strictly read-only. See [baseline](docs/source-baseline.md). Use only read-only Git with `--no-optional-locks`. Never write or probe writes, alter its index, configuration, branches, metadata, dependencies or files, execute its application code, install there or run its npm scripts. Avoid the original development directory except Git's necessary read-only shared worktree metadata. Stop and report blocked source access.
- Destination local commits, development branches, merges and pushes to the destination are authorized subject to permissions and task scope. Never administer settings or permissions, modify another repository, force push or discard unrelated work. Keep unattended work on development branches. Never merge to main during unattended weekend work.
- **Initial audit only** — destination main, offline documentation only. No scaffolding, implementation, installations, backend, network, external services, GitHub connectors, remote Git or pushes. Local documentation commit only if already permitted. Stop after reporting. Later implementation requires a subsequent assignment.

## Independent reconstruction

Reconstruct the application independently from confirmed functional requirements, UX specifications, domain knowledge and external contracts.

Use the legacy implementation to discover and verify required behavior.

Existing algorithms, data structures, component boundaries, dependencies and processing pipelines carry no presumption of correctness or architectural suitability.

This applies equally to the legacy project and the implementation already completed in the destination.

Prefer the simplest maintainable architecture satisfying confirmed product requirements, correctness and measured performance targets.

Preserve recognizable functional organization where practical.

Significant architectural decisions require owner review before implementation.

## Domain and implementation rules

Read [domain knowledge](docs/domain-knowledge.md) before migration work. Consult the [PSID and timestamp audit](docs/telemetry-audit.md) and keep user-confirmed facts separate from inferred behavior.

- Use reference evidence to check intended UX and business behavior. Require behavioral evidence for simplification. Profile processing and rendering before performance changes. Record uncertain differences for user review.
- Select variant-only configuration, capabilities, components and modules at build time wherever practical using APP_VARIANT. Share the application core. Keep hardware, controller capabilities, received data and interaction decisions at runtime.
- Interpret telemetry by actual API property identifiers. Never map PSIDs to schemas or introduce PSID abstractions. Isolate any required legacy wire fields in the operation's service adapter. Preserve existing contracts pending confirmation. Never infer physical sensor identity from measurement type.
- Preserve UT64 (deviceTime) and received telemetry ts (receivedAt) independently with original wire names. Verify representation, units and precision before conversion. Never silently substitute, average away or impose global precedence on these clocks. Document ambiguous operation-specific choices. Require regression tests for both clocks and metric routing by actual API identifiers.

## Confirmed migration updates • 2026-12-23

- Ignore legacy tests. Keep the new foundation suite and extend it from confirmed behavior.
- Use the [per-property averaging dictionary](docs/averaging-defaults.json) and [storage rules](docs/architecture.md#parameter-specific-averaging). Parameterize special cases. Never average arbitrary numeric metadata.
- Fix incomplete WebSocket handling during implementation. Restore handlers and subscriptions, clean up resources and reject stale events.
- Keep spectrum offsets open for a later reference update. Exclude NTU-only commands from ABS at build time, including timers and priming paths.
- Unreachable devices remain selectable for historical queries. Hide device controls, reject device commands and cancel pending actions when reachability is lost. Keep date, history and visualization controls usable.

## Parity requirements

Verify UX and appearance against the reference and confirmed owner decisions. Preserve required workflows, business logic, endpoints, payloads, response semantics, WebSocket behavior, calculations, formatting, units and all controller and device differences. Keep hash routing unless a justified change is approved. No silent UX fixes, speculative redesign or unnecessary abstractions. Preserve uncertain functions and record questions. Remove only demonstrated obsolete code. Optimize only measured bottlenecks with behavior checks.

Use npm, latest Active LTS Node.js, latest stable React and latest compatible stable TypeScript (strict) and Vite replacing Webpack. Verify versions at implementation. Use React Router, Vitest, React Testing Library and Playwright. Prioritize Windows 11 and Chrome. Serve single-user on-premises at `/` with Docker and Nginx. Support localhost and LAN.

All application configuration is build-time. Exactly NTU (omit APP_VARIANT) and ABS (APP_VARIANT=Absorbance). Controller type is independent. Preserve addresses and flags in [build profiles](docs/build-variants.md). build_* denotes production, others local development, *_abs* Absorbance, *_vok* remote worker, *_panel_pc* machine-specific. Replace URL branding with independent build-selected default or Renolit logos, extensible to more brands and properties. Keep placeholder token semantics and required API session initialization behind replaceable authentication and authorization allowing all initially. No login requirement. Keep future user management possible.

## Accelerated development • Phase 11 onward

Prioritize working features and preserved behavior. Keep D38. Reuse sound components directly where appropriate. Run strict TypeScript, relevant lint, focused calculations, transitions and command tests, affected variants and relevant builds. Capture representative screenshots where useful. Keep decisions and checkpoints concise. Avoid repeated full suites, brand matrices, profiling and technical reviews during routine implementation. Profile significant regressions or architecture changes. Never relax UX, business behavior, measurement or clock integrity, hardware safeguards, resource cleanup, build isolation, repository boundaries or incremental Git checkpoints. Maintain [deferred validation](docs/deferred-validation.md) through stabilization and release.

## Testing and safety

Follow [testing strategy](docs/testing-strategy.md). Use risk-based validation. Run TypeScript, lint and focused affected tests. Preserve meaningful assertions, parameterize equivalent cases, and broaden regression coverage for shared infrastructure. Use `npm run check` and `npm run test:e2e` for foundation changes. Exercise differing build paths, avoid duplicate runs across demonstrably shared brands and variants, and reserve exhaustive validation for A6. Benchmark processing and rendering changes on equivalent workloads. Record failures, retries and skips. Use [local setup](README.md). Cover units, components, API contracts, mocked sockets, telemetry, controllers, both variants, branding, visual regression and end-to-end workflows. Later read-only backend requests are authorized subject to sandbox permissions. Judge side effects by behavior. Never automatically modify backend data or device state. Prepare manual user-run mutation tests. Automated CRUD needs separate approval for isolated data and cleanup. Keep physical sensor manipulation, power cycling and hardware-dependent tests disabled placeholders. Report skipped hardware separately, never as passing.

## Operating commands

- **Migration status** — inspect progress and working state, report without implementation.
- **Resume migration** — read persistent progress and continue the next authorized task.
- **Checkpoint and pause** — reach a safe stop, record incomplete work and validation, commit where appropriate and stop.
- **Continuous migration** — work autonomously through eligible tasks, validate and checkpoint each meaningful unit.
- **Weekend migration** — continue eligible work independently on a development branch, avoid unattended live API operations, checkpoint frequently, maintain pending questions and defer ambiguity, external permissions, hardware and blockers. Respect requested stop times where possible. Never promise unattended persistence.
- **Sync reference** — verify branch and HEAD, compare last reviewed commit to current reference read-only, document affected tasks and update reviewed baseline after review. Never modify the reference.
- **Review migration** — compare implementation to reference and report omissions, regressions and unresolved differences.
