# Vaultmarks — documentation

Vaultmarks is three deliverables:

| Thing | Where | What it is |
| --- | --- | --- |
| **Browser extension** | `extension/` | One codebase that builds for Chromium (`extension/manifest.json`) and Firefox (manifest generated at `npm run pack:firefox`). |
| **Obsidian viewer** | `obsidian/vaultmarks.md` | A DataviewJS page that renders the same notes as a searchable library inside Obsidian. |
| **Tooling** | `scripts/`, `tests/` | Per-browser packaging and the `node --test` suite. |

## Guides

- **Install and use:** the root [`README.md`](../README.md).
- **Manual test checklist:** [`manual-test-checklist.md`](manual-test-checklist.md) — the parts only a human in a browser can check (folder picker, real writes, the Firefox Sync flow, Obsidian rendering).
- **Brand assets and voice rules:** [`brand/README.md`](brand/README.md).
- **Publishing:** [`store-listing.md`](store-listing.md) (copy + permission justifications) and [`privacy-policy.md`](privacy-policy.md) (the live policy URL for both stores).

## Design record

- [`superpowers/specs/`](superpowers/specs/) — what was built and why (approved designs).
- [`superpowers/plans/`](superpowers/plans/) — how each piece was built, task by task.

The Firefox work is recorded in
[`superpowers/specs/2026-12-12-vaultmarks-firefox-design.md`](superpowers/specs/2026-12-12-vaultmarks-firefox-design.md)
and [`superpowers/plans/2026-12-12-vaultmarks-firefox.md`](superpowers/plans/2026-12-12-vaultmarks-firefox.md).
