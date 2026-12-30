# EZMEMS frontend

React and TypeScript application for on-premises Station telemetry, history, recordings, labels, Places and Board alarms. The frontend builds independently. Live use requires the EZMEMS API. Tests use intercepted services.

## Run locally

Use Node 26.15.1 (`.nvmrc`), npm 11.11.0 and Chrome. In a fresh PowerShell terminal at the repository root, install once and start one variant.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [Telemetry](http://localhost:9202/#/telemetry). Stop with Ctrl+C. For ABS use `npm.cmd run dev:abs`. The default backend is `http://localhost:3000`. Opening the app creates a session. Use only an approved backend.

## Build settings

Profiles live in [cfg/env](cfg/env) and are loaded by [cfg/profile.ts](cfg/profile.ts). Environment overrides take precedence. Restart Vite or rebuild after changes. Keep APP_VARIANT unset for NTU or when selecting ABS by profile. Its only supported value is `Absorbance`. APP_BRAND accepts `default` or `renolit` independently. BE_URL accepts a public HTTP(S) origin with optional port. Never include credentials, a path, a query or secrets.

```powershell
$env:APP_VARIANT = $null
$env:APP_BRAND = "renolit"
$env:BE_URL = "http://localhost:3000"
npm.cmd run show:profile -- onprem_abs
npm.cmd run dev:compare -- --mode onprem_abs
```

Use [127.0.0.1:9203](http://127.0.0.1:9203/#/telemetry) for [side-by-side comparison](docs/owner-comparison.md). Substitute `onprem` for NTU. Clear overrides with `$env:BE_URL = $null` and `$env:APP_BRAND = $null` before using [worker or panel profiles](docs/build-variants.md) or same-origin production builds.

## Development

[App.tsx](src/App.tsx) owns hash routes. [Components](src/components) consume [services](src/svc) and [telemetry utilities](src/utils). See [domain rules](docs/domain-knowledge.md), [architecture](docs/architecture.md) and [owner handover](docs/owner-handover.md) before changing processing or device commands.

| Task                                                   | PowerShell command                                                                                        |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Fast checks                                            | `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test -- session chartHistory`                       |
| Static checks, formatting and all unit/component tests | `npm.cmd run check`                                                                                       |
| Build and run intercepted Chrome workflows             | `npm.cmd run test:e2e`                                                                                    |
| Production build, replacing dist                       | `npm.cmd run build:ntu` or `npm.cmd run build:abs`                                                        |
| Check the matching output                              | `npm.cmd run verify:build -- ntu default` with `ntu` or `abs`, then `default` or `renolit`                |
| Processing and retention                               | `npm.cmd run bench:processing`, `npm.cmd run bench:ranges`, `npm.cmd run bench:memory`                    |
| Short production Chrome profiles, one at a time        | `npm.cmd run bench:grid`, `npm.cmd run bench:list`, `npm.cmd run bench:model`, `npm.cmd run bench:charts` |

For full regression run `check` and `test:e2e` in a fresh shell, then set `$env:APP_VARIANT = "Absorbance"` and repeat `npm.cmd test` and `npm.cmd run test:e2e`. Clear the variable afterward. Set APP_BRAND separately for branded checks. See [deployment](docs/deployment.md) for production configuration, Docker, proxy verification and rollback.

## Troubleshooting

- Check Node and npm versions, then run `npm.cmd ci` if dependencies are missing. For a busy port use `npm.cmd run dev -- --port 49203`.
- For an unexpected build run `npm.cmd run show:profile -- onprem` with the intended mode. Check inherited environment values and restart.
- If startup fails, check API availability and allowed origins, then choose **Retry startup**. For socket denial check the backend session and WebSocket upgrades before reloading. Preview serves static files without the Nginx proxy.
- Use current Chrome with WebGL enabled. Check storage permissions if defaults disappear. Settings are separate per origin. After an interrupted write, check saved state before retrying.
