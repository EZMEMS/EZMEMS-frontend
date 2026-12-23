# Source baseline

Verified locally on 2026-12-21.

| Item | Value |
|---|---|
| Destination | `C:\projects\github\EZMEMS-frontend` |
| Initial destination | main, unborn locally, pre-existing untracked .vscode/ left alone. Remote state unverified |
| Reference | `C:\projects\github\EZMEMS-mgmt-FE-reference` |
| Branch | rewrite-reference |
| Initial source commit | `074105bd0a1c98f140e4fec5f3e2ef138e671e4c` |
| Last reviewed source commit | `074105bd0a1c98f140e4fec5f3e2ef138e671e4c` |

Sandbox reported workspace-write, restricted network and protected destination Git metadata. Reference directory readable, no reparse points found in reference or tracked symlinks. Git's ownership check required a process-only exact path exception under the offline sandbox identity. No persistent trust change. From destination, use this PowerShell pattern when required.

```powershell
$r = 'C:/projects/github/EZMEMS-mgmt-FE-reference'
git --no-optional-locks -c safe.directory=$r -C $r rev-parse --abbrev-ref HEAD
git --no-optional-locks -c safe.directory=$r -C $r rev-parse HEAD
```

Cached diff-index against HEAD, diff-files with fsmonitor disabled and nonignored untracked listing all returned zero paths. 673 tracked files. For sync, use the same prefix with `diff --no-ext-diff --no-textconv --name-status <last-reviewed> HEAD` and inspect affected files. Preserve initial SHA.

## Follow-up on 2026-12-23

Reverified the same branch and HEAD for the [targeted PSID and clock audit](telemetry-audit.md). Included keyword counts for demo fixtures without reviewing their bulk data. New [domain knowledge](domain-knowledge.md) distinguishes user-confirmed rules from legacy assumptions.

## Scope

Static inspection of source, imports, call sites, config, tests and deployment only. No runtime, server, device, visual, dependency or remote verification. Counts use Git tracked paths and ripgrep physical lines (`rg -c '^' src` including blanks and comments). 569 files, 103,263 lines including 16 demo service files with 49,543 lines, dominated by two 23,804-line geTelemetryFromDB fixtures. Excluding that directory gives 553 files and 53,720 lines, still including styles, icons, drafts and legacy code. No detailed review of bulk fixture rows, lockfile, generated data, bundles or binaries.

See [inventory](source-inventory.md), [contracts](api-contracts.md) and [build profiles](build-variants.md). Paths there are relative to the reference, component names usually denote same-named JSX files.
