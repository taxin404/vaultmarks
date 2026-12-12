# Vaultmarks Firefox Port — Implementation Plan

> **Layout note (2026-12-12):** the extension now lives under `extension/`
> (one codebase, two manifests). Paths below predate that move.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Vaultmarks run in Firefox as a faithful clone, storing notes in OPFS and adding an explicit Push-to-vault / Import-from-folder bridge, while leaving the Chromium build intact.

**Architecture:** One shared `src/`. A tiny `api` shim (`browser ?? chrome`) replaces every `chrome.*` call. `vaultfs.js` chooses its backend at call time: a stored IndexedDB handle or `showDirectoryPicker` present → today's FSA path; otherwise OPFS (`navigator.storage.getDirectory()` → `Vaultmarks` child). A new `sync.js` pushes notes out via `downloads.download` and imports a folder via `webkitdirectory`, keyed by URL. `scripts/pack.mjs` emits per-browser manifests, a Firefox `.xpi`, and keeps the repo root loadable for Chromium.

**Tech Stack:** Plain ESM, no runtime deps, Node `--test`, Manifest V3.

**Spec:** `docs/superpowers/specs/2026-12-12-vaultmarks-firefox-design.md`

## Global Constraints

- No runtime dependency and no bundler; plain ES modules only.
- Chromium manifest and Chromium behaviour unchanged (`favicon`, picker flow).
- Firefox: `browser_specific_settings.gecko.id = "vaultmarks@taxin404"`, `strict_min_version: "115.0"`, permissions `activeTab, scripting, storage, downloads` (no `favicon`).
- Note format, markdown/paths/notes logic and the DataviewJS viewer are untouched.
- `npm test` stays green after every task.
- OPFS store root is the `Vaultmarks` child of the OPFS root; `storePath = ''`.

## Review Focus

1. Push of a note/collection containing `| " * ? : < >`, a control char, or a trailing dot/space must sanitize, never throw.
2. Import where the URL already exists must skip and count, never duplicate or overwrite.
3. Import path includes the selected folder name; it must be stripped so collections do not nest under it.
4. First run on Firefox (no `storeLabel`) must auto-create the OPFS store, never show a folder picker.
5. Chromium must keep the picker path and must not show Sync (no `downloads` permission).

---

### Task 1: `api` shim and `chrome.*` removal

**Files:**
- Create: `src/lib/webext.js`
- Modify: `src/lib/settings.js`, `src/lib/ui.js`, `src/lib/capture.js`, `src/library/library.js`
- Test: `tests/webext.test.js`

**Interfaces:**
- Produces: `export const api = globalThis.browser ?? globalThis.chrome;`

- [ ] **Step 1: Write the failing test** — `tests/webext.test.js` reads each of the four files and asserts it contains `import { api }` from the right relative `webext.js` and contains no `chrome.` token (regex `/\bchrome\./`).
- [ ] **Step 2: Run it, expect FAIL** — `node --test tests/webext.test.js`.
- [ ] **Step 3: Implement** — add `src/lib/webext.js`; in the four files add the import and replace every `chrome.` with `api.` (`src/lib/*` use `./webext.js`, `library.js` uses `../lib/webext.js`).
- [ ] **Step 4: Run** — `npm test`, expect green.
- [ ] **Step 5: Commit** — `feat: add cross-browser api shim`.

---

### Task 2: OPFS backend in `vaultfs.js`

**Files:**
- Modify: `src/lib/vaultfs.js`
- Test: `tests/vault-fs.test.js` (add cases)

**Interfaces:**
- Produces: `export function hasDirectoryPicker()`, `export async function openOpfsStore(rootHandle)`.
- `pickStore()` returns `{ vaultName: null, storePath: '', storeLabel: 'Vaultmarks (this browser)', obsidianLinks: false }` on the OPFS branch.
- `getStoredStore()` / `requireWritableStore()` resolve the OPFS `Vaultmarks` child when no record exists and no picker is present.

- [ ] **Step 1: Write failing tests** — `hasDirectoryPicker()` is `false` without `globalThis.showDirectoryPicker` and `true` after setting it; `openOpfsStore(fakeRoot)` returns the four settings and creates a `Vaultmarks` directory under `fakeRoot`.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** — `const OPFS_DIR = 'Vaultmarks'`; `hasDirectoryPicker()`; `opfsRoot()`; branch in `pickStore`, `getStoredStore`, `requireWritableStore` (`record → FSA; else picker? throw 'no-store' : opfsRoot`). Keep IndexedDB record handling first so existing tests stay on the FSA fake.
- [ ] **Step 4: Run** — `npm test`, expect green (existing 165 + new).
- [ ] **Step 5: Commit** — `feat: OPFS storage backend for vaultfs`.

---

### Task 3: Favicon gating

**Files:**
- Modify: `src/lib/ui.js`
- Test: `tests/pages.test.js` (add assertion)

**Interfaces:**
- `faviconUrl(pageUrl, size)` returns `''` unless the manifest declares `favicon`; otherwise `api.runtime.getURL('/_favicon/…')`.

- [ ] **Step 1: Failing test** — assert `ui.js` computes favicon URL only when `favicon` is in `getManifest().permissions` (source regex).
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** — guard with `api.runtime.getManifest()?.permissions?.includes('favicon')`.
- [ ] **Step 4: Run** — `npm test`.
- [ ] **Step 5: Commit** — `feat: gate _favicon on permission`.

---

### Task 4: `src/lib/sync.js`

**Files:**
- Create: `src/lib/sync.js`
- Test: `tests/sync.test.js`

**Interfaces:**
- `export function sanitizeSegment(name)` / `export function sanitizePath(path)`
- `export async function pushNotes(notes, { readText, download, onProgress })` → `{ pushed, failed }`; `notes` are parsed notes (`key`); `download({ filename, text })`.
- `export async function downloadMarkdown({ filename, text })` (browser glue: Blob URL + `api.downloads.download` + revoke).
- `export async function importNotes(entries, { hasUrl, write })` → `{ added, skipped }`; `entries` are `{ path, text }`; strips the first path segment; `write(dir, base, text)`.

- [ ] **Step 1: Failing tests** — `sanitizeSegment('a:b*c?') === 'a-b-c-'`; trailing dots/spaces trimmed; `sanitizePath` keeps `/` structure and maps `..`; `pushNotes` calls `download` once per note with a sanitized `filename`; `importNotes` strips the first segment (`vault/Bookmarks/x.md` → dir `Bookmarks`, base `x`) and skips when `hasUrl` true.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** per signatures; parse URL with `parseNote`; use `sanitizePath` for push filenames.
- [ ] **Step 4: Run** — `npm test`.
- [ ] **Step 5: Commit** — `feat: sync bridge (push + import)`.

---

### Task 5: Library wiring (first run + Sync UI)

**Files:**
- Modify: `src/library/library.js`
- Test: `tests/pages.test.js`

**Interfaces:**
- `init()`: when `storeLabel` is empty and no picker, call `chooseFolder()` (OPFS) instead of showing onboarding.
- `renderSettings()`: add a Sync section when `typeof api.downloads !== 'undefined'` — Push to vault, Import folder, persistence status + Request persistence; keep Rescan, Change folder (picker only), Close.
- `pushAll()` and `promptImport()` wire `pushNotes`/`importNotes` to `readFileText`, `downloadMarkdown`, `writeNewFile`, `findByUrl`.

- [ ] **Step 1: Failing test** — `library.js` references `pushNotes`, `importNotes`, `promptImport`, `pushAll`, `api.downloads`, and the OPFS first-run branch.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** the wiring; reuse existing `toast`, `h`, dialogs, `refresh`.
- [ ] **Step 4: Run** — `npm test`.
- [ ] **Step 5: Commit** — `feat: Firefox first run + Sync settings`.

---

### Task 6: Packaging and manifests

**Files:**
- Create: `scripts/pack.mjs`
- Modify: `package.json`
- Test: `tests/manifest.test.js`

**Interfaces:**
- `npm run pack` → `dist/chromium/` + `dist/vaultmarks-chromium.zip`
- `npm run pack:firefox` → `dist/firefox/` + `dist/vaultmarks-<version>.xpi`
- Firefox manifest: permissions `['activeTab','scripting','storage','downloads']`, `browser_specific_settings.gecko = { id: 'vaultmarks@taxin404', strict_min_version: '115.0' }`.

- [ ] **Step 1: Failing test** — import the manifest builder (pure `firefoxManifest(base)` exported from `scripts/pack.mjs`) and assert permissions, gecko id, and no `favicon`.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** the builder + copy/zip (Node `zlib`/`node:fs`; a minimal store-only ZIP writer).
- [ ] **Step 4: Run** — `npm test`; run `npm run pack:firefox` and confirm `dist/firefox/manifest.json` exists.
- [ ] **Step 5: Commit** — `build: per-browser packaging`.

---

### Task 7: Docs

**Files:**
- Modify: `README.md`, `docs/manual-test-checklist.md`

- [ ] **Step 1: README Firefox section** — install via signed XPI, first run auto-store, Sync (downloads folder = vault, disable "always ask"), OPFS durability/`persist()`, limitations.
- [ ] **Step 2: manual checklist Firefox pass.**
- [ ] **Step 3: Run** — `npm test`.
- [ ] **Step 4: Commit** — `docs: Firefox install and sync`.