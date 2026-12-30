# EZMEMS frontend

The on-premises application supports hash navigation, theme, session bootstrap, device hierarchy and default settings. Open Telemetry, select a board and use List view or a measurement tab to switch between Realtime and Static. Offline boards also offer History. Use Settings to choose units, period, scale and backup preferences. Grid and compact readings and the Pressure, Flow, Temperature, EC and pH charts are available. Hover for details or toggle the eye to hide the readout. In Static, drag the handles or the selected range to zoom. Use the arrow keys for individual observations and Escape to restore the full range. Reload selection queries the previewed interval. Opening either date picker also commits the preview in individual charts. In List view, use Reload selection to commit it. Backup settings are preferences only. Information is disabled.

In [Combined List view](docs/architecture/m17.md), use View legend to choose traces. The browser remembers these choices separately for each application variant. Switch to Custom Y axis to edit the limits of one measurement group at a time. The readout shows each sensor's observation time when it differs from the selected time.

[NTU charts](docs/architecture/m19.md) show 90°, direct and backscattered groups. Each eye hides one readout. A shared brush selects a static interval. In the [ABS build](docs/architecture/m20.md), open a spectrum from Grid or its tab. Select a wavelength on the plot or with a button. Drag the historical ruler or use its arrow keys. Hollow markers are retained measurements with their own original times. Spectrum offsets remain unavailable.

See [M18 benchmarks and separate overnight grid and chart commands](docs/performance/m18.md).

## Navigation

Opening / or clicking the logo opens #/telemetry. Device Manager and Label Management use #/device-manager and #/label-management. #/alerts edits Board thresholds. Use Alarm sets to copy to selected Stations. ALERT_HIGHLIGHT_MS configures Grid highlighting (default 15000). Old default and Renolit bookmarks for supported screens redirect to the same unbranded routes. Unknown paths return to Telemetry.

## Owner comparison

Use the [side-by-side checklist](docs/owner-comparison.md) to compare the original with the rewrite on 127.0.0.1:9203. Run `npm.cmd run show:profile -- onprem` to inspect the selected settings and `npm.cmd run dev:compare -- --mode onprem` to start the rewrite.

For a fast change run `npm.cmd run typecheck` and `npm.cmd test -- session chartHistory` with the relevant file names. Use `npm.cmd run check` for the full static and unit gate. After a production build run `npm.cmd run verify:build -- ntu default` with the matching variant and brand. Use `npm.cmd run bench:ranges` for history clipping, `npm.cmd run bench:grid` for short Grid profiles and `npm.cmd run bench:model` for Grid with 3D.

## Run locally

Use Node 26.15.1 LTS (see .nvmrc), npm 11.11.0 and Chrome. The package also accepts Node 24.11+ within 24 LTS. Run `npm ci` then `npm run dev`. Open http://localhost:9202/ with a local backend on port 3000. Opening the app requests a session and sensor types. Tests use isolated responses.

| Command                                                                       | Purpose                                                        |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `npm run dev`                                                                 | NTU development                                                |
| `npm.cmd run dev -- --mode onprem_abs`                                        | ABS development in PowerShell                                  |
| `npm.cmd run dev -- --mode onprem_local_panel_pc`                             | Panel PC backend                                               |
| `npm run build`                                                               | Production with build_onprem defaults                          |
| `npm run build:ntu` or `npm run build:abs`                                    | Select a production profile and replace dist/                  |
| `npm run preview`                                                             | Preview dist/ locally. No Nginx proxy                          |
| `npm run check`                                                               | Type checking, ESLint, Prettier check and Vitest               |
| `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run format` | Individual checks or formatting                                |
| `npm test`, `npm run test:e2e`                                                | Unit/component tests or production build and Chrome smoke test |

## Build settings

Set ROOT_PLACE_NAME to change the displayed name of the real root Place (default Root). Device Manager changes directory membership even for offline Stations. Place removal unassigns Stations before deleting empty Places. Check the refreshed directory if interrupted.

Profiles live in cfg/env. See [addresses](docs/build-variants.md). In PowerShell use `npm.cmd` for argument forwarding. Public environment overrides take precedence over the selected profile. Omit APP_VARIANT for NTU or set it to Absorbance. APP_BRAND accepts default or renolit independently. BE_URL is an HTTP(S) origin including port, empty for same-origin. DEBUG_WS_TELEMETRY accepts true or false. Never place secrets in client configuration.

```powershell
$env:APP_BRAND = "renolit"
npm run build:abs
$env:APP_BRAND = $null
```

For development from another machine, use a trusted LAN, set BE_URL to the reachable backend origin and run `npm.cmd run dev -- --host 0.0.0.0`. The backend must permit that development origin. Production uses same-origin requests through Nginx.

See [deployment and verification](docs/deployment.md) for profile settings, isolated proxy tests, troubleshooting and rollback.

## Docker

```sh
docker build -t ezmems-frontend .
docker build --build-arg BUILD_PROFILE=build_onprem_abs --build-arg APP_BRAND=renolit -t ezmems-frontend:abs-renolit .
```

Run on a Docker network where `web-api` resolves to the backend on port 3000. Publish container port 80 at the site root. Nginx proxies /api and /ws including WebSocket upgrades. Rebuild to change configuration.

See [migration progress](docs/migration-progress.md) for remaining work.
