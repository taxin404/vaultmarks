# Vaultmarks — Firefox port design

> **Layout note (2026-12-12):** the extension now lives under `extension/`
> (one codebase, two manifests). Paths below predate that move.

- **Date:** 2026-12-12
- **Status:** draft for approval
- **Branch:** `firefox` in `/home/taxin/Work/vaultmarks`
- **Related:** `2026-11-15-vaultmarks-design.md` (approach A: pure extension +
  `showDirectoryPicker()`), which this document extends to a second browser.

## 1. Intent and why

Vaultmarks is a Chromium MV3 extension that saves the current page as a
Markdown note in an Obsidian vault folder the user picks, and renders that same
folder as a searchable, editable library. The author wants the **same tool**
working in Firefox, as a faithful back-to-back clone: the same panel, tab,
features and behaviour — not a reduced build.

The blocker is one API. Storage is the **File System Access API**:
`showDirectoryPicker()` plus a user-chosen `FileSystemDirectoryHandle` kept in
IndexedDB. Firefox does not implement the FSA pickers and, per Mozilla's
published position, never will. It *does* implement the Origin Private File
System (OPFS, `navigator.storage.getDirectory()`), which exposes the identical
`FileSystemDirectoryHandle` surface — but it is private to the extension, so
Obsidian cannot see it.

Resolution (option A): run the whole app over OPFS, and add an explicit
**Sync** bridge that pushes the notes out as real `.md` files and imports a real
vault folder back in. Everything the extension does today keeps working; getting
files into and out of the Obsidian vault becomes an explicit action instead of a
live folder grant.

## 2. Goals

- A Firefox build that runs the entire current feature set unchanged: panel +
  tab, search/sort/keyboard, quick-add, capture, collections, nested
  collections, drag-and-drop, edit/rename, move, trash, conflict detection,
  settings, onboarding.
- The storage layer keeps the exact interface the UI already uses, so
  `src/library/library.js` changes as little as possible.
- Notes are real Markdown files in OPFS, one per bookmark, same frontmatter
  format, so all existing markdown/notes/paths logic and tests are untouched.
- A **Sync** bridge: push the library to a real vault folder as `.md` files,
  and import a real vault folder back into the extension store.
- One source tree; both browsers build from it. `npm test` still passes.

## 3. Non-goals

- Live writes into a user-picked folder in Firefox. Impossible without a native
  helper (Approaches, option B) — rejected by the author.
- A background service worker. Still none.
- Firefox for Android in v1 (OPFS works there, but `downloads` and the panel
  layout are out of scope).
- Changing the note format, the DataviewJS viewer, or Chromium behaviour.

## 4. Anti-goals

- Making the Chromium build worse. Chrome keeps `_favicon` and the folder
  grant.
- A runtime dependency or a bundler. No build step to *use*; the only added
  tooling is a packaging script.
- Storing bookmark data in `browser.storage`. OPFS is the store; storage holds
  settings only.
- Losing or silently rewriting existing notes during Import.

## 5. Constraints

- **Firefox has no FSA pickers.** Confirmed current (2026) on MDN/caniuse and
  Mozilla's standards position.
- **OPFS in Firefox** (since FF 111) supports `getDirectoryHandle`,
  `getFileHandle`, `createWritable`, `getFile`, `removeEntry`, `isSameEntry`,
  and async iteration (`entries()`) on the main thread. It does **not** support
  `FileSystemHandle.move()`, `queryPermission`/`requestPermission`, or
  persistent permissions.
- **`chrome.*` in Firefox** is a callback-based alias. `browser.*` is
  promise-based everywhere current (Firefox always; Chrome 148+; Chrome MV3
  `chrome.*` also returns promises).
- **Firefox `downloads.download()`** writes only inside the downloads
  directory; `filename` is a relative path there, `conflictAction: "overwrite"`
  is supported, absolute paths are not. Filename rules are stricter than the
  library's: `| " * ? : < >`, components starting/ending with `.` or space, and
  `../` are rejected.
- Extension pages are secure contexts, so OPFS and `downloads` are usable from
  the panel and the tab.
- OPFS is subject to storage eviction unless the origin is persisted.

## 6. Approaches considered

| # | Approach | Trade-off | Verdict |
|---|----------|-----------|---------|
| A | **OPFS store + explicit Sync to/from vault** | No helper; full library works; files reach the vault only when you Sync | **Chosen** |
| B | Extension + **native-messaging** companion app | Exact Chromium parity, live; needs a per-machine helper install — the anti-goal the original design rejected | Rejected by the author |
| C | Capture-only: `downloads.download` each note, drop the library | Smallest change; loses search/edit/collections — not a clone | Rejected |

**Why A.** `src/lib/vaultfs.js` was written to be swappable (original design
§5) and already guards the APIs Firefox lacks (`queryPermission`,
`requestPermission`, `move`, `isSameEntry`). OPFS speaks the same
`FileSystemDirectoryHandle` dialect, so the disk layer runs almost unchanged.
Sync is the one genuinely new piece.

**The honest cost.** Until Sync, a note lives only in OPFS: Obsidian and the
phone do not see it, and OPFS can be evicted. Sync is explicit, not a live
folder. This is stated in the UI, not hidden.

## 7. The how — decisions

### 7.1 Browser API access (one shim, no dependency)

Add `src/lib/webext.js`:

```js
export const api = globalThis.browser ?? globalThis.chrome;
```

`globalThis.browser` is the promise-based namespace in Firefox (always) and
Chrome 148+; older Chrome's `chrome.*` returns promises under MV3. One
expression yields a promise-returning API in every target, so no
`webextension-polyfill` is needed. Every `chrome.` call in `capture.js`,
`settings.js`, `ui.js`, and `library.js` becomes `api.`.

`api` is read at call time inside functions, so the Node tests that import these
modules keep running.

### 7.2 Storage backend (`src/lib/vaultfs.js`)

The backend is chosen at call time by one test — **`typeof globalThis.showDirectoryPicker === 'function'`** — so the same `src/` needs no build-time
transform:

- **Picker present (Chromium):** today's path unchanged — `pickStore()` calls
  `showDirectoryPicker`, stores `{ handle, storePath }` in IndexedDB,
  `requireWritableStore()` resolves it.
- **Picker absent (Firefox):** `pickStore()` resolves the OPFS store root
  (`await navigator.storage.getDirectory()`, then a fixed `Vaultmarks` child,
  `storePath: ''`) and stores no handle. `getStoredStore()` returns the OPFS
  root; `requireWritableStore()` returns it too.

This keeps `src/library/library.js` and `src/lib/settings.js` nearly untouched:
`getStoredStore()`, `pickStore()`, `permissionOf()` (returns `'granted'` for
OPFS handles via the existing guard), and `isLegacyStoreRecord()` (false when
no IndexedDB record) all keep their signatures. `renderSettings`, `init`, and
the onboarding/reconnect flow branch on the same `hasPicker` test.

**Tests stay green by construction.** `tests/vault-fs.test.js` seeds a fake
IndexedDB `currentHandle` for the destructive-path tests and injects
`globalThis.showDirectoryPicker` for the picker tests. The rule is: *a stored
IndexedDB record wins; otherwise, if a picker exists the store is `no-store`;
otherwise use OPFS.* The fake record therefore keeps every existing test on the
FSA path; the new OPFS test injects an OPFS-like root and clears the record.

`move()` is absent in Firefox, so rename/move/trash take the existing
copy-then-remove fallback — already exercised by the test's `allowFileMove =
false` lever.

**First run on Firefox** needs no folder and no gesture: `init()` calls
`pickStore()` automatically when there is no `storeLabel` and no picker, then
`refresh()`; the library opens empty with a Sync hint. Chromium keeps its
onboarding button.

### 7.3 Sync bridge (`src/lib/sync.js`, new)

- **Push to vault.** For each note, `api.downloads.download({ url, filename,
  conflictAction: 'overwrite' })`, `url` being a
  `Blob([text], { type: 'text/markdown' })` object URL (revoked after). Filename
  is `sanitizePath(<collection path>/<filename>.md)`. This recreates the
  collection tree under the browser's downloads directory; the user points
  Firefox's download folder at their vault (or a subfolder) once, disables
  "always ask where to save", and later pushes overwrite in place. Files the
  library deletes or renames are not removed from the vault (the downloads API
  cannot delete) — stated in the copy.
- **Sanitizer.** `sanitizePath` maps each segment to what Firefox accepts:
  replace `| " * ? : < >` and control chars with `-`, trim leading/trailing
  spaces and dots, collapse `..`, cap segment length, keep the `.md` suffix and
  the collection structure. Because it always removes trailing dots/spaces, the
  Firefox 127–129 dot+space directory bug is avoided, so
  `strict_min_version: "115.0"` is safe.
- **Import from folder.** `<input type="file" webkitdirectory>` reads `.md`
  files (`webkitRelativePath`) and writes them **verbatim** into the OPFS store,
  creating collections from the path. Merge rule: **keyed by URL** — a note
  whose `url` already exists is skipped and counted ("already present"); a new
  URL is written as-is, and a filename that collides becomes ` (2)`, ` (3)` via
  the existing `uniqueFilename`. Nothing existing is overwritten or
  re-serialised.
- Both run in the tab (not the popup). Settings gains a **Sync** section with
  **Push to vault**, **Import folder**, and the Firefox limitation text.

### 7.4 Favicon

`faviconUrl()` returns `api.runtime.getURL('/_favicon/…')` only when the
running manifest declares `favicon` (Chromium). On Firefox it returns `''` and
the existing `faviconSources()` fallbacks (own icon → Google → DuckDuckGo)
cover it. No feature is lost.

### 7.5 Manifests and packaging

Add `scripts/pack.mjs`:

- `npm run pack` → `dist/chromium/` with the current manifest (keeps
  `favicon`).
- `npm run pack:firefox` → `dist/firefox/` with:
  - same `version`, `name`, `description`, `action`, `icons`,
    `host_permissions`;
  - `permissions`: `activeTab`, `scripting`, `storage`, `downloads` (no
    `favicon`);
  - `browser_specific_settings.gecko`: `{ id, strict_min_version: "115.0" }`
    (OPFS 111, `storage.session` 115).
  - optionally `navigator.storage.persist()` support needs no manifest key.

The repo root stays loadable-unpacked for Chromium development; Chromium never
shows Sync because its manifest has no `downloads` permission, so the Sync UI is
gated on `typeof api.downloads !== 'undefined'` (Firefox only).

**Install path (decided, §8):** a permanent, AMO-unlisted signed XPI installed
on stock Firefox, so the OPFS library survives restarts. `pack:firefox` zips
`dist/firefox/` into a `.xpi` ready to upload for signing; the README install
step is "sign once, then install the signed `.xpi`".

### 7.6 Storage durability

On first setup the Firefox build calls `navigator.storage.persist()` and reads
`navigator.storage.persisted()`; Settings → Sync shows **"Storage: persistent"**
or a warning that the browser may clear the library, with a **Request
persistence** button. Push/Import copy still recommends a real vault copy as the
durable one.

### 7.7 Tests and docs

- `tests/manifest.test.js` asserts the Chromium manifest and the generated
  Firefox manifest (permissions, gecko id, no `favicon`).
- `tests/vault-fs.test.js` keeps its Node FSA fake; add an OPFS-root case
  (injected root, cleared record).
- New `tests/sync.test.js`: `sanitizePath` (illegal chars, trailing dot/space,
  `..`, length), Push path mapping (flat + nested collection), Import
  path→collection mapping and the URL-keyed skip.
- `tests/pages.test.js` gains the Sync ids.
- README: a **Firefox** section (install, first run, Sync, downloads-folder
  setup, eviction note); `docs/manual-test-checklist.md` gains a Firefox pass.

## 8. Install / distribution — decided

**Permanent signed XPI via AMO (unlisted), installed on stock Firefox.** The
library lives in OPFS and must survive a restart, which rules out a temporary
add-on. Consequences for the plan:

- `pack:firefox` emits **both** `dist/firefox/` (loadable/dev) and a zipped
  `dist/vaultmarks-<version>.xpi` for upload to AMO's unlisted signing flow.
- `browser_specific_settings.gecko.id` is a stable, permanent id (for example
  `vaultmarks@taxin404`) so the origin/storage stays the same across updates.
- `browser_specific_settings.gecko.data_collection_permissions` is
  `{ required: ["none"] }`: Vaultmarks uploads nothing, and AMO refuses to sign
  new submissions without this declaration.
- README: install = upload the `.xpi` to AMO for signing once, then install the
  signed file; subsequent updates repeat it. `about:debugging` temporary loading
  stays a dev-only note with an explicit "OPFS may be cleared on restart"
  warning.
- Because the id and origin are stable, OPFS persists across restarts and
  updates; `navigator.storage.persist()` (§7.6) further protects it from
  eviction.

## 9. What is left to the builder

- Exact copy for the Firefox Sync panel and the persistence warning.
- Where the Sync section sits in Settings and its styling (existing palette).
- The `gecko.id` string and the exact `dist/` layout; whether `pack.mjs` also
  emits a ready-to-sign `.xpi` (it can once §8 is settled).
- Whether Push streams note-by-note with a progress count or fires all and
  reports a total (design assumes a count).
- Detecting Firefox's "always ask where to save" (surface a hint on a failed or
  duplicated download).