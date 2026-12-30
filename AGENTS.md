# EZMEMS frontend maintenance

Start with [developer setup](README.md), [owner handover](docs/owner-handover.md) and the relevant [decisions](docs/decisions.md). Read [domain knowledge](docs/domain-knowledge.md) before changing behavior and the [clock and property audit](docs/telemetry-audit.md) for telemetry work. Distinguish owner decisions from observations, proposals and open contracts.

## Boundaries

- Verify location and branch first. Work and write only in `C:\projects\github\EZMEMS-frontend`. Never follow filesystem links outside authorized paths, change global configuration or external files, disable the sandbox or request unrestricted access. Keep credentials, tokens and session details out of files, fixtures, screenshots, logs and reports.
- `C:\projects\github\EZMEMS-mgmt-FE-reference` on `rewrite-reference` is optional and strictly read-only. Follow the [source baseline](docs/source-baseline.md). Use only read-only Git with `--no-optional-locks`. Never write, probe writes, alter its files, Git state, dependencies or metadata, install there, run scripts or execute its code. Avoid the original development directory except necessary read-only shared Git metadata. Stop and report blocked source access.
- Local commits, development branches, merges and pushes to the destination are authorized within task scope and permissions. Checkpoint incrementally. Never administer settings or permissions, modify another repository, force push or discard unrelated work or owner artifacts. Keep unattended work on development branches. Never merge to main during unattended weekend work.

## Independent reconstruction

D38 applies to both implementations. Derive behavior from confirmed requirements, UX, domain knowledge and [contracts](docs/api-contracts.md). Check parity with targeted evidence. Prefer simple maintainable designs, preserve recognizable workflows and reuse sound components. Significant architecture changes need owner review. Preserve appearance, routes, endpoints, payloads, WebSocket behavior, calculations, precision, units and hardware differences. Avoid silent fixes, speculative redesign and removal without evidence. Record uncertainties for review. Profile before optimizing and compare equivalent workloads.

## Application and domain

- Windows 11 and Chrome, single-user on-premises at `/` via Docker and Nginx, localhost or LAN. Vite, strict TypeScript, React Router hash routes. Use npm and Active LTS Node. Verify stable React and compatible stable TypeScript and Vite for upgrades. Preserve replaceable allow-all authorization, placeholder token semantics and required session initialization. No login.
- All application configuration is build-time. Keep [profiles](docs/build-variants.md), addresses and flags. Omit APP_VARIANT for NTU or set Absorbance for ABS. APP_BRAND selects default or renolit independently of URLs. Share the core. Select variant configuration, modules and capabilities at build time wherever practical. Exclude NTU-only commands, timers and priming paths from ABS. Hardware, controller, received data and interaction decisions are runtime concerns.
- A Station has one Board and one replaceable Sensor at a time. Preserve exact Board strings. Never infer Sensor identity from a measurement. Use actual API property identifiers, never PSID abstractions or schema mappings. Isolate required legacy fields in the service adapter.
- Keep UT64 (deviceTime) and receipt ts (receivedAt) independent with original wire names. Verify representation, units and precision before conversion. Never substitute, average away or give either clock global precedence. Document operation-specific ambiguity. Plot UT64 and age connectivity by ts. Preserve zeros, gaps and all valid history across replacements.
- The backend owns historical reduction. The frontend owns live processing, display conversion and formatting. Follow the [architecture](docs/architecture.md), [averaging dictionary](docs/averaging-defaults.json) and [storage rules](docs/architecture.md#parameter-specific-averaging). Parameterize exceptions. Never average arbitrary metadata. Restore subscriptions and handlers, reject stale events and release resources.

## Safety and verification

- Keep offline history, dates and visualization available. Hide device controls, block commands and cancel pending actions on loss of eligibility. Apply D23 and D63 at dispatch. Never retry ambiguous writes. Preserve the real root, Station data and recordings during Place or label changes.
- Use synthetic data and intercepted services. Attended read-only backend checks require scope and sandbox permission. Judge side effects by behavior. Never automatically change backend data or device state. Automated CRUD requires separate approval for isolated data and cleanup. Prepare [manual mutation tests](docs/manual-verification.md). Keep physical manipulation, power cycling and hardware-dependent tests disabled and report skips separately.
- Follow [testing strategy](docs/testing-strategy.md) and D58. Ignore legacy tests. Extend Vitest, Testing Library and Playwright coverage without weakening assertions. Run strict types, relevant lint, calculations, transitions, command safeguards and affected builds. Test both clocks and actual metric routing. Use `npm run check` and `npm run test:e2e` for foundation changes. Cover differing variants and brands, controllers, contracts, mocked sockets and visual workflows proportionately. Avoid redundant matrices during routine work. Record failures, retries and skips. Maintain [external validation gates](docs/deferred-validation.md).

## Migration records

Autonomous migration ends with Phase 19. For explicit migration or reference work, read [progress](docs/migration-progress.md), [plan and operating commands](docs/migration-plan.md), [decisions](docs/decisions.md) and [open questions](docs/pending-questions.md). Record IDs, checks, differences, blockers and next work at each checkpoint. Update decisions and questions with evidence. Never infer acceptance. Respect D70 exclusions and [deferred functionality](docs/owner-handover.md).
