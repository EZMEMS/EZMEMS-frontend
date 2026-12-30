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

Open List or a measurement tab to switch between Realtime and Static. Offline Boards also offer History. In Static drag the handles or the selected interval, use the arrow keys for individual observations and Escape to restore the full range. Reload selection requests the previewed interval. Opening a date picker also commits the preview in individual charts.

In [List](architecture/m17.md), View legend selects traces per variant. Custom Y axis edits one group at a time. Readings show their own observation time when different from the selected time. [NTU groups](architecture/m19.md) share a historical brush. For [ABS](architecture/m20.md), choose a wavelength on the plot or with a button. Move the historical ruler by dragging or using arrow keys. Hollow markers retain earlier measurements with their original times.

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
