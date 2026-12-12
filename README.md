![Vaultmarks](docs/brand/banner.svg)

# Vaultmarks

**Save on desktop. Read on your phone. Keep the files.**

![Chromium MV3](https://img.shields.io/badge/Chromium-MV3-6d4ae0?style=flat-square)
![No server](https://img.shields.io/badge/server-none-14101f?style=flat-square)
![Obsidian](https://img.shields.io/badge/Obsidian-vault-6d4ae0?style=flat-square)
![Markdown](https://img.shields.io/badge/storage-Markdown-c4b5fd?style=flat-square)

Vaultmarks saves the page you are on as a Markdown note in your Obsidian vault,
from the Chromium toolbar. The same folder opens as a searchable library inside
Obsidian, so the phone is a first-class reading surface. No server, no account,
no database: the files are the product.

![The Vaultmarks panel in dark mode](docs/brand/panel.png)

*The panel in dark mode: collections on the left, saved bookmarks on the right.*

## Two places, one library

<p align="center">
  <img src="docs/brand/phone.png" alt="The Vaultmarks viewer at phone width" width="390">
</p>

<p align="center"><em>The viewer at phone width: search, nested collections and editable cards.</em></p>

On the desktop, one click captures the page: title, URL, description, cover,
favicon and tags. The note lands in the collection you choose, in the same
format the Obsidian Web Clipper uses.

On the phone, open `obsidian/vaultmarks.md` in Obsidian. The viewer block reads
the same folder: search, nested collections, covers, edit and fast add, with
nothing to install beyond Dataview. Every bookmark stays a plain `.md` file, so
Obsidian Sync, git or any backup tool carries it.

## What you get

- **Panel** — the toolbar icon opens a two-pane panel: a collections sidebar
  and the bookmark list with search, sorting and keyboard navigation, sized
  for a Chromium popup (780×600). **Save page** captures the page you are on
  (title, URL, description, cover, favicon, tags); the **+** next to the
  search box opens a quick-add panel for the current page or any pasted link.
- **Tab** — the expand button opens the same page as a full-width tab; the
  panel and the tab are one codebase and one dataset, so they can never drift.
- **Obsidian view** — `obsidian/vaultmarks.md` is a ready-made DataviewJS
  page that renders the same folder as a searchable, collapsible library,
  with covers, edit/delete, metadata refresh and fast add. No extension needed
  to read it. Saved from a phone with no connection, the bookmark is written
  straight away and its description and cover are filled in on the next online
  open.
- **Surgical writes** — editing a bookmark patches only the keys it owns and
  leaves the rest of the note (comments, unknown keys, body, line endings,
  BOM) exactly as Obsidian wrote it.

## Requirements

- Chromium 128+ (developed and tested on Chromium 155), **or Firefox 115+**.
  Chromium uses the File System Access API and a folder you pick; Firefox uses
  the extension's private store plus **Sync** (see [Firefox](#firefox)).
- On Chromium, an Obsidian vault folder. Vaultmarks uses the `Bookmarks`
  subfolder inside the folder you pick when it exists.
- Node.js 20+ — only needed for the tests and packaging.

## Install

1. Clone the repository, or use **Code → Download ZIP** and unzip it:

   ```bash
   git clone https://github.com/taxin-404/vaultmarks.git
   ```

2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder (it contains
   `manifest.json`).

After pulling an update, press the reload icon on the extension card and
reopen the panel.

### Firefox

Firefox has no File System Access API, so the library lives in the extension's
private storage and **Sync** moves notes to and from your vault.

```bash
npm run pack:firefox
```

That writes `dist/firefox/` and `dist/vaultmarks-firefox-<version>.xpi`. Upload
the `.xpi` once to [addons.mozilla.org](https://addons.mozilla.org/developers/)
for **unlisted** signing (no public listing), then install the signed file from
`about:addons` → gear → **Install Add-on From File…**. The permanent id
(`vaultmarks@taxin404`) keeps the stored library across restarts and updates.

For quick iteration, open `about:debugging#/runtime/this-firefox` → **Load
Temporary Add-on** → `dist/firefox/manifest.json`. A temporary add-on is removed
when Firefox restarts and its storage may be cleared, so use it only for
testing.

## First run

On first run the panel shows **Choose your Obsidian vault folder**; clicking it
opens the library tab, where you pick your vault root (for example
`~/Documents/notes`). The picker runs in a tab because a folder-permission
prompt can otherwise close the popup. The grant covers reading and writing
inside that folder only.

Chromium can remember that grant. When it asks, choose **Allow on every
visit**: Vaultmarks then reopens the saved folder without prompting, including
after a restart. Choosing **Allow this time** grants access only until the panel
closes, so the next launch shows the **Reconnect folder** banner; one click
re-grants access and rebuilds the list.

If the banner comes back every time, Chrome is not keeping the grant: click
**Reconnect folder** and pick **Allow on every visit** in the prompt.

Vaultmarks used to store the `Bookmarks` subfolder instead of the vault root.
Chrome files the grant under the folder you picked, so that old record could
never match it and reconnected on every launch. On the first launch after
updating, the banner asks once to **Choose vault folder**; after that the
grant is remembered. A flat vault needs no action.

**Firefox first run** has no folder to choose: the store is created inside the
extension automatically and the library opens empty. Use **Settings → Sync →
Import folder** to bring in an existing vault.

## Usage

**Save page.** On a normal web page, click the toolbar icon and press
**Save page**. The title, description and cover are pre-filled, and the
collection defaults to the last one you used; adjust them, add tags and pick a
collection, then press **Save**. Click the Collection field to open a searchable
list: the search box sits at the top, and the current collection stays selected
until you pick another one. If the URL is already saved, Vaultmarks says
where it lives and offers **Open** or **Save anyway**. The note then appears in
the list, and its detail view offers **Open in Obsidian**.

Capture follows the page itself: on sites that change content without a reload
(YouTube, for example) it reads the URL and the current video's structured
data, so the note matches what is on screen rather than the first video or the
previous page. YouTube only refreshes its Open Graph tags on a full load, so
after an in-app navigation Vaultmarks takes the title from the browser tab,
drops a description it cannot prove belongs to this video, and builds the cover
from the video ID instead of showing the previous video's image. On X, where a
logged-in page has no meta description and points
its preview image at a logo, it reads the post text and media from the page:
the title becomes *Author (@handle) on X*, the description is the post, and the
cover is its photo or video still. Facebook posts work the same way without the
author title. Logged-in GitHub leaves the description meta tags off repository
pages, so Vaultmarks reads the repository's About text and rebuilds the cover
from the repository URL. On logged-out GitHub pages it removes the
"Contribute to … development by creating an account on GitHub." sentence that
GitHub appends to every repository description. When Open Graph tags are
missing, it reads the page's JSON-LD instead, preferring the article, product
or video node over the site-wide `WebSite` block so the page itself wins over
the site tagline. It also drops generic preview images — X's logged-in logo,
WordPress's blank image and tracking pixels, and spacer files — because a
favicon tile looks better than a fake cover. When a page publishes no
description at all —
Wikipedia, for instance — Vaultmarks falls back to the opening paragraph of the
article, and only when the page's heading matches its title, so app shells and
feed pages never donate an unrelated teaser.

**Quick add.** Press **+** next to the search box. An inline panel opens with
the current tab's URL filled in; press <kbd>Enter</kbd> to fetch and save it.
Paste any other link to add that page instead. Vaultmarks fills the title,
description, cover, favicon, the `bookmarks` tag and today's date, saves into
the collection shown (click it to search), and closes the panel. When the page
cannot be reached, the panel switches to Title/Description fields so the note
can still be saved. A duplicate URL is refused with *Already saved in ...*.

**New** (right side of the list header) opens the empty form when you need a
bookmark that is not the page you are on — paste the URL and fill it in by
hand.

**Panel and tab.** The panel and the full tab (opened with the expand button)
are the same page: search, list and detail are identical. The tab hides
**Save page** and **+** because there is no page to capture there; **New**
still works. Type in the search box (or press <kbd>/</kbd>) to filter by
title, description, URL, domain or tags; matches are highlighted and
<kbd>Esc</kbd> clears them. Click a collection in the sidebar to filter by
folder. The sort control in the list header switches between **Newest**,
**Oldest** and **Title A–Z**, and remembers the choice. Click a tag in a
bookmark's details to see everything with that tag; the chip in the header
clears the tag filter.

**Keyboard.** <kbd>/</kbd> search · <kbd>↑</kbd>/<kbd>↓</kbd> select ·
<kbd>Enter</kbd> details · <kbd>e</kbd> edit · <kbd>d</kbd> delete ·
<kbd>n</kbd> new · <kbd>Home</kbd>/<kbd>End</kbd> first/last ·
<kbd>Esc</kbd> clear the selection or filters.

Hover a row for three actions:

- **Details** — cover, title, URL, description, date, tags and collection,
  with **Open**, **Copy link**, **Edit**, **Move to...**, **Delete**,
  **Open in Obsidian** and **Close**.
- **Edit** — change the title (this renames the file), URL, description,
  tags or collection.
- **Delete** — asks in a small panel dialog, then moves the note to the hidden
  `.vaultmarks-trash` folder inside the store; nothing is hard-deleted.

**New** in the list header creates a note by hand. **+** next to
*Collections* creates a folder at the store root. Collections are plain
folders, so folders made in Obsidian appear here too. Drag a collection row
onto another one to nest it, or onto **All bookmarks** to move it back to the
root; Vaultmarks refuses a drop that would put a collection inside itself.

**Settings** (gear, sidebar header) shows the store folder, how many notes were
skipped, the version, and **Rescan** / **Change folder**.

### Conflicts

Vaultmarks remembers the exact bytes of every note it loaded. If a note
changes in Obsidian between loading and saving, the write is refused with
*"This note changed in Obsidian. Reload and try again."* and a **Reload**
button. Nothing is ever overwritten blindly.

## Data format

Each bookmark is one `.md` file using the same frontmatter keys as the
Obsidian Web Clipper:

```markdown
---
title: "Vaultwarden"
url: "https://vaultwarden.example"
created: 2026-07-28
description: "Lightweight, self-hosted Bitwarden-compatible password manager server."
image: "https://example.com/cover.png"
favicon: "https://example.com/favicon.ico"
tags:
  - "bookmarks"
  - "selfhosted"
---

![](https://example.com/cover.png)

Lightweight, self-hosted Bitwarden-compatible password manager server.

[Open original ↗](https://vaultwarden.example)
```

- `tags` always contains the base tag `bookmarks` (hidden from the UI). New
  notes always include it.
- `created` is written as a plain `YYYY-MM-DD` date.
- `image` and `favicon` are omitted when there is nothing to write; existing
  values are never truncated.
- **Cover fallback:** if a note has no `image` key, the first image in the
  body (`![](...)`) is used as the thumbnail; failing that, a favicon tile is
  shown. Notes that only ever stored a cover in the body still display one —
  no rewriting required.
- Any `.md` note with a `url` key is picked up, including notes made by the
  Obsidian Web Clipper. Unknown keys and the body are left untouched.
- Filenames come from the title (capped at 120 characters / 200 bytes) and
  collisions get ` (2)`, ` (3)`, ... case-insensitively.
- Notes with dot-prefixed names or folders are ignored, as are any files that
  are not `.md` or that have no `url`.

## Firefox

Firefox does not implement the File System Access API, so it cannot write to a
folder you pick. Vaultmarks keeps the library in the extension's private
storage instead, and two actions in **Settings → Sync** move notes across the
gap. Everything else — the panel, the tab, search, collections, editing,
trash — works as on Chromium.

**First run.** Vaultmarks asks you to choose your Obsidian vault folder and
imports its notes into Firefox's local storage (Firefox cannot write to the
picked folder, so the copy lives here). Use **Import folder** again after
editing in Obsidian, and **Push to vault** to write notes back.

**Push to vault.** Writes every note as a `.md` file into the browser's
download folder, rebuilding your collections as folders. Point Firefox's
download folder at your vault (or the `Bookmarks` folder inside it) and turn
off *Always ask you where to save files* (Settings → General → Files and
Applications). Later pushes overwrite notes in place. Notes you delete or
rename in the library stay in the vault, because the downloads API cannot
delete files.

**Import folder.** Reads a real vault folder back into the library. Import is
additive and keyed by URL: notes whose URL is already present are skipped, so
nothing is overwritten. Nested collections are recreated from the folder tree.

**Storage durability.** Firefox can evict extension storage under disk
pressure. On first setup Vaultmarks requests persistent storage, and
**Settings → Sync** shows whether it was granted with a **Request persistence**
button. A Push to a real vault is the durable copy; treat the in-extension
store as a working copy.

### Install

Build with `npm run pack:firefox`, upload the resulting
`dist/vaultmarks-firefox-<version>.xpi` to addons.mozilla.org once for unlisted
signing, then install the signed file. The permanent id keeps the stored
library across restarts and updates.

## Browse the library inside Obsidian

`obsidian/vaultmarks.md` is a DataviewJS page that renders the same
`Bookmarks` folder as a searchable, nested library — no extension needed to
read it, only Obsidian.

1. Install and enable the **Dataview** community plugin.
2. In **Settings → Community plugins → Dataview**, turn on **Enable
   JavaScript Queries**. Dataview does not run `dataviewjs` blocks without it.
3. Copy `obsidian/vaultmarks.md` into your vault (the root is fine) and open
   it; the block runs automatically.

What it does:

- **Folder tree** — collections and nested collections as plain, collapsible
  rows with item counts, sorted alphabetically, with a guide line that runs
  down from each folder's chevron.
- **Cards** — cover from the frontmatter `image` (falling back to the first
  body image), favicon tile when there is no cover, title, two-line
  description and the URL.
- **Search** — title, description, URL, tags and folder names, with matches
  highlighted. <kbd>Esc</kbd> clears it; folders auto-expand while searching.
- **Edit / Delete** — the pencil opens the note; the trash button arms itself
  and a second click moves the note to Obsidian's trash.
- **Refresh metadata** — the circular arrow re-fetches a bookmark and fills
  only the description, cover and favicon that are missing or empty. A
  description or cover you already wrote is never replaced, and the card
  updates as soon as the note is saved.
- **Fast add** — `+` next to the search box: paste a link, pick a collection
  and press <kbd>Enter</kbd>. Click the folder field to open a searchable list
  (search box at the top); the current folder stays selected until you pick
  another one. The page fetches title, description, cover and
  favicon through Obsidian's `requestUrl` and writes a note in the format
  above. Duplicate URLs are detected; when a page cannot be reached
  (offline or blocked) it switches to a small Title/Description form so the
  bookmark can still be saved.
- **Phone layout** — controls, cards and the folder tree adapt to phone-width
  panes: 34–40px touch targets, 16px inputs so iOS does not zoom on focus, and
  a single-line ellipsised URL.

The page expects the notes in a top-level `Bookmarks` folder, exactly where
the extension writes them. If your store lives elsewhere, change the folder
in the first line of the block (`dv.pages('"Bookmarks"')`).

## Permissions

| Permission | Why |
| --- | --- |
| `activeTab` + `scripting` | Read the title, description, image and favicon of the page you are on, only when you press **Save page** in the panel. |
| `host_permissions` (`http`, `https`) | Fetch a link you paste into **+** so its title, description, cover and favicon can be filled. |
| `favicon` (Chromium only) | Show site icons from Chromium's cache for notes that have no cover. |
| `storage` | Remember small settings (last collection, store label); on Chromium, the folder handle. |
| `downloads` (Firefox only) | Write notes into your vault folder from **Sync → Push**. |

There is no background service worker. Host access is used only for a URL you
paste into the quick-add panel; pages you browse are not collected in the
background.

## Storage guarantees

- On Chromium, Vaultmarks reads and writes **only** inside the folder you pick.
  On Firefox it writes to the extension's private store and, only when you
  press **Push**, to the download folder. Nothing is uploaded anywhere.
- Deletes go to `<store>/.vaultmarks-trash/` as
  `ISO-timestamp--original-name.md`.
- Extension storage holds only settings (and, on Chromium, the folder handle);
  the notes are the source of truth. On Firefox, Sync keeps a vault copy.
- Every bookmark is a plain file, so Obsidian Sync, git, Syncthing or any
  backup tool works unchanged. Uninstalling the extension or revoking the
  folder grant leaves every note in place.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| "Reconnect folder" banner | Chromium dropped the folder grant on restart. Click **Reconnect folder**. |
| "Folder not found; choose it again." | The folder moved or was renamed. Click the button and re-pick it. |
| "This page can't be saved." | Browser-internal pages (`chrome://...`, the Web Store, `file://`) can't be read. Use a normal web page. |
| "This note changed in Obsidian. Reload and try again." | The note changed after the library loaded it. Click **Reload**, re-apply your edit. |
| "Already saved in <collection>" | The URL is already in the vault; open it, or use **Save anyway** to add a second note. |
| **Open in Obsidian** does nothing | Obsidian must be installed and registered for `obsidian://` links in that browser. |
| The viewer note shows the code block instead of the library | Enable Dataview, then turn on **Enable JavaScript Queries** in its settings. |
| The viewer shows "0 bookmarks" | The notes are not in a top-level `Bookmarks` folder; point `dv.pages('"Bookmarks"')` at your store. |
| Firefox shows an empty library | The store is empty. Use **Settings → Sync → Import folder** and pick your vault's `Bookmarks` folder. |
| **Push to vault** writes to Downloads, not my vault | Set Firefox's download folder to your vault and turn off "Always ask you where to save files". |
| Firefox lost notes after a restart | A temporary add-on does not persist. Install the signed `.xpi`; use **Request persistence** in Settings → Sync. |

## License

Vaultmarks is free software: you can redistribute it and/or modify it under
the terms of the **GNU General Public License, version 3**. It is distributed
in the hope that it will be useful, but **without any warranty**, without even
the implied warranty of merchantability or fitness for a particular purpose.

The full terms are in [`LICENSE`](LICENSE). If you distribute a modified
version, the GPL requires you to make the corresponding source available under
the same license.

## Repository layout

Vaultmarks is three things: the **browser extension** (one codebase that builds
Chromium and Firefox), the **Obsidian viewer**, and the **build tooling**. All
the documentation is indexed in [`docs/README.md`](docs/README.md).

| Path | Contents |
| --- | --- |
| `extension/` | The browser extension: one codebase that builds for Chromium and Firefox. |
| `extension/manifest.json` | Chromium MV3 manifest; no background worker, host permissions for links pasted into **+**. |
| `extension/src/library/` | The panel/tab page: HTML, CSS and the UI logic. |
| `extension/src/lib/` | Note parsing and surgical writing, indexing and search, paths, File System Access and OPFS storage, capture and Sync. |
| `extension/icons/` | Toolbar and store icons. |
| `obsidian/` | The DataviewJS viewer page. |
| `tests/` | `node --test` suites. |
| `scripts/` | `pack.mjs` per-browser build, manifest builders, store-only ZIP writer. |
| `docs/` | Design notes, the manual test checklist, and `docs/brand/` with the logo assets, screenshots and guide. |

## Development

There is no build step to run the extension. Edit the files under `extension/`,
press the reload icon on the extension card in `chrome://extensions`, and reopen
the panel; the tab view reloads with it.

For Firefox, `npm run pack:firefox` builds `dist/firefox/` and a `.xpi`;
Chromium packaging is `npm run pack`.

### Tests

```bash
npm test
```

Plain `node --test` with no dependencies: manifest/permissions, note parsing
(CRLF, BOM, quoted and inline tags, body-cover fallback), surgical patching,
filenames, the index/search/date/URI helpers, page-metadata capture, and the
extension pages (no inline scripts/handlers, wiring ids present), the Sync
helpers and the per-browser manifests.

### Manual checks

`docs/manual-test-checklist.md` holds the parts a test cannot cover: the
folder picker, real writes in Chromium, and Obsidian rendering.

Brand assets, the palette and the voice rules live in
[`docs/brand/README.md`](docs/brand/README.md).
