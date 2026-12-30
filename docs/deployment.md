# On-premises deployment

Use Windows 11 Pro or IoT, Chrome and an approved Linux container engine. Qualify an i5 with 16 GB alongside the site's other containers. Serve at / on a trusted network. The client allows access without login and still needs backend session initialization. Never put secrets in a build, URL or report. No external runtime CDN is required.

## Build from a clean checkout

See [local setup](../README.md#run-locally). Use Node 26.15.1 and npm 11.11.0 as tested. Run npm.cmd ci with the lockfile. Use a fresh PowerShell session with no inherited application overrides.

| Purpose | Command or setting |
|---|---|
| Local NTU or ABS | npm.cmd run dev or npm.cmd run dev:abs |
| Worker or panel PC | npm.cmd run dev -- --mode onprem_local_vok, onprem_abs_local_vok, onprem_remote_vok or onprem_local_panel_pc. Select just one approved mode from the [address table](build-variants.md). |
| Production | npm.cmd run build:ntu or npm.cmd run build:abs. Each replaces dist. Use node bench/verify-build.mjs ntu default with the corresponding ntu/abs and default/renolit arguments. |
| Validation | npm.cmd run check. Set APP_VARIANT to Absorbance for npm.cmd test in ABS. After a matching production build and environment use node node_modules/@playwright/test/cli.js test --workers=1. |

Build-time values override cfg/env files. Omit APP_VARIANT for NTU. The ABS profiles set Absorbance. APP_BRAND is default or renolit. ROOT_PLACE_NAME defaults to Root. BE_URL is empty for production or a public HTTP(S) origin with optional port for direct access. Use the same scheme family for sockets (ws or wss derived automatically). DEBUG_WS_TELEMETRY is true or false, false in the two production profiles. No telemetry logger is enabled. The remaining debug and Azure on-prem profiles are explicit development or site-specific choices. Cloud stage is excluded.

Docker accepts BUILD_PROFILE (build_onprem or build_onprem_abs), APP_BRAND, ROOT_PLACE_NAME and these build arguments. Changing container runtime variables cannot change compiled values.

| Setting | Default |
|---|---|
| CONNECTIVITY_POLL_MS / CONNECTIVITY_OFFLINE_MS | 10000 / 120000 |
| LIVE_TIMELINE_MODE / LIVE_TIMELINE_DELAY_MS | continuous (also freeze) / 3000 |
| OPTICAL_PERSISTENCE_MS / ALERT_HIGHLIGHT_MS | 180000 / 15000 |

Use positive integer milliseconds up to 2147483647, with zero allowed only for timeline delay. Query limit 1000, export limit 500000 and initial period 30000 ms are source settings in src/config/index.ts. The averaging dictionary is required at build time.

## Docker examples

Use a disposable build host and the repository root. Select the build profile and brand independently.

```sh
docker build -t ezmems-frontend .
docker build --build-arg BUILD_PROFILE=build_onprem_abs --build-arg APP_BRAND=renolit -t ezmems-frontend:abs-renolit .
```

## Owner-run isolated Docker verification

Run from the repository root on a disposable Docker host with approved image and package access. The Compose project uses a temporary internal network, a fixture named web-api, read-only test script mounts and no host ports. Do not attach the real API. Repeat for all four pairs. The standalone node bench/proxy-check.mjs command checks only the loopback fixture.

```powershell
$project = "ezverify" + [guid]::NewGuid().ToString("N")
foreach ($profile in "build_onprem","build_onprem_abs") {
  foreach ($brand in "default","renolit") {
    $env:BUILD_PROFILE = $profile
    $env:APP_BRAND = $brand
    try {
      docker compose -p $project -f compose.verify.yaml up --build --abort-on-container-exit --exit-code-from check
      if ($LASTEXITCODE -ne 0) { throw "Failed $profile $brand" }
    } finally {
      docker compose -p $project -f compose.verify.yaml down
    }
  }
}
$env:BUILD_PROFILE = $null
$env:APP_BRAND = $null
```

Expect the static, API and upgrade checks to pass. Verify Chrome refresh at /#/telemetry and /#/alerts during site acceptance. Fragments stay client-side. Index and model revalidate, hashed assets are immutable and missing assets return 404. API responses must be no-store. Nginx streams downloads, proxies /api and /ws to web-api:3000 and upgrades both telemetry sockets. Keep session-bearing paths and queries out of logs.

## Site handoff and rollback

- Build with the selected arguments using [Docker examples](#docker-examples). Record the Git SHA, build values, image digest, current working image and network settings. Use an immutable site tag. The final image needs the backend DNS name web-api on the approved Docker network. Publish port 80 through the site's existing localhost or LAN ingress at the root. For HTTPS terminate TLS at the approved proxy and forward upgrades.
- Verify the backend's session, sensor types, hierarchy, Board directory, connectivity, live, history, alert and record contracts using the [owner checklist](manual-verification.md). Keep the host clock synchronized.
- If 9202 is busy, leave the running process alone and use npm.cmd run dev -- --port 49203. Preview lacks the production proxy. For 502 or socket failures check network membership, service readiness, session validity and upgrade forwarding. For a blank screen check the entry page and matching hashed files. For 3D check GLB MIME, GPU and WebGL support.
- On failure restore the previous whole image and its network mapping using the site procedure. Refresh open tabs and recheck session and read-only history. A frontend rollback cannot undo server writes or device actions. Reconcile them separately before retrying.
