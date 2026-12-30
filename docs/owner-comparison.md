# Side-by-side owner check

Leave the original frontend running on its existing port. Never run the read-only reference checkout. On the comparison PC use Chrome and a fresh PowerShell session at the destination. Use Node 26.15.1 with npm 11.11.0. A fresh checkout needs npm.cmd ci once.

```powershell
Set-Location C:\projects\github\EZMEMS-frontend
git status -sb
$env:APP_VARIANT = $null
$env:APP_BRAND = "default"
$env:BE_URL = "http://localhost:3000"
$mode = "onprem"
npm.cmd run show:profile -- $mode
npm.cmd run dev:compare -- --mode $mode
```

Open **http://127.0.0.1:9203/#/telemetry** beside the original. Use Ctrl+C to stop only this terminal's server. Restart after changing settings. Use **onprem_abs** for ABS and **renolit** for that logo independently. Keep APP_VARIANT unset when selecting the variant by mode. Set BE_URL to the same approved HTTP(S) backend origin as the original, without a path, query or credentials. To use an [existing worker or panel mode](build-variants.md) clear BE_URL first with `$env:BE_URL = $null`. Normal standalone development uses npm.cmd run dev on localhost:9202.

The profile command reports public build inputs. Confirm #root data-variant, header logo and optical tabs in the loaded page. If 9203 is busy use another free port on the rewrite only. The backend must allow the comparison origin. Opening a page initializes a separate session. In Chrome Network check successful connectivity and live WebSocket upgrades under /api/telemetry/ and periodic [] polling. Verify Board selection subscribes to its exact string ID. Do not copy session paths, query strings, tokens or network archives.

## Compare in this order

Use identical Chrome zoom, Windows scaling, theme, time zone and viewport. Settings are separate per origin. Start in Static with the same Board, local dates, units, scales and legend. Compare actual UT64 timestamps, since two live windows may advance differently.

| Screen | Owner observations |
|---|---|
| Hierarchy and General | Long names, scrolling, connection from receipt ts, Sensor identity, firmware, orientation and offline History access. |
| Grid and Compact | Match actual values and precision, including negatives, zero, missing and TEMP bars. Check original time and units before comparing rounding. |
| List and individual charts | Match propNames, tsFrom, tsUntil and limit. Compare returned times and values, gaps, manual bounds, hover, zoom and Reload selection. Check PRS/FLW mean and stats, TEMP weighted bars, EC units and pH. |
| Optical tabs | NTU grouped traces and units. ABS categorical wavelength order, independent channel ages, UV and historical ruler. |
| Alerts | Edit then cancel, compare threshold units and disabled rows. Observe existing unselected-Board events, Grid highlighting and snooze. |
| Settings, labels, recordings and markers | Compare defaults, marker times, per-Board intervals and label associations. Verify Escape, keyboard focus, contrast and panel layout. |
| Device Manager | Compare root, nesting, assignment and unassigned Stations. Keep historical access available offline. |

Read-only comparison first. Do not run commands, edits or overlapping writes from both clients. Use the separate [manual verification plan](manual-verification.md) for isolated mutations and hardware. For each discrepancy record screen, build, sanitized Board alias, time range, property, raw and displayed values, expectation and paired redacted screenshots.
