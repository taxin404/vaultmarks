# Store listing copy and permission justifications

Copy/paste material for AMO (Firefox) and the Chrome Web Store. Keep the
manifest `name` and `description` in sync with the short description below.

## Shared

- **Name:** Vaultmarks
- **Short description (≤132 chars):**
  Save each web page as a Markdown note in your Obsidian vault.
- **Category:** Productivity
- **Privacy policy URL:**
  https://github.com/taxin404/vaultmarks/blob/main/docs/privacy-policy.md
- **Icon (128×128):** `extension/icons/icon-128.png`
- **Screenshot (1280×800):** `dist/screenshot-panel-1280x800.png`

## Firefox (AMO)

- **Summary:** Save bookmarks as Markdown notes in your Obsidian vault. On
  Firefox the library lives in the browser, and Sync moves notes to and from
  your vault.
- **Description:**

  > Vaultmarks saves the page you are on as a Markdown note in your Obsidian
  > vault, with title, URL, description, cover, favicon and tags. The same notes
  > render as a searchable library inside Obsidian.
  >
  > Firefox cannot write to a folder you pick, so the library lives in the
  > browser’s local storage and two buttons bridge the gap: **Import folder**
  > reads a vault folder in, and **Push to vault** writes the notes back as
  > `.md` files. Everything is a plain file you own — no server, no account, no
  > database.
  >
  > - Save the current page or a pasted link, with metadata filled in.
  > - Search, sort, collections, tags, edit, move and trash.
  > - Notes use the same frontmatter as the Obsidian Web Clipper.

- **Permissions:** `activeTab`, `scripting`, `storage`, `downloads`, and access
  to `http`/`https` sites (to fetch a link you paste and to save the page you
  ask for).
- **Data collection:** none.

## Chrome Web Store

- **Short description (≤132 chars, matches the manifest):**
  A bookmark extension that saves each bookmark as a Markdown note in your
  Obsidian vault — capture on desktop, read on your phone.
- **Detailed description:**

  > Vaultmarks saves the page you are on as a Markdown note in your Obsidian
  > vault — title, URL, description, cover, favicon and tags — and shows that
  > same folder as a fast, searchable library from the toolbar.
  >
  > Everything is plain Markdown. There is no server, no account and no
  > database: the files are the product, so Obsidian Sync, git or any backup
  > tool carries them to your phone. Notes use the same frontmatter keys as the
  > Obsidian Web Clipper.
  >
  > Save the current page or a pasted link, organise notes into nested
  > collections, search by title, description, URL, domain or tag, and edit,
  > move or delete without ever rewriting the parts of a note you did not touch.

- **Single purpose:**
  Save web pages as Markdown bookmark notes in your Obsidian vault and browse
  them.
- **Permission justifications:**
  - `activeTab` — read the current page’s title, description, image and favicon
    only when you press **Save page**.
  - `scripting` — run that metadata reader in the active tab for the same
    one-time capture.
  - `favicon` — show a site’s cached icon in bookmark cards.
  - `storage` — remember small UI settings (last collection, sort order, store
    label); the chosen folder handle is kept here too. No bookmark data.
  - `host_permissions` (`http://*/*`, `https://*/*`) — fetch the metadata of a
    link you paste into **Quick add** or choose to save, and load favicon
    services for the site’s domain. Nothing is collected in the background.
- **Remote code:** No, not using remote code.
- **Data usage:** the extension does not collect, store off-device, or share
  personal data. If the form asks which data types are involved, page content is
  read locally only when you ask to save it (disclose “Website content” as
  processed locally, not transmitted). Certify limited use.
- **2-Step Verification** is required on the Google account before publishing.

## Build artifacts

- Chrome package (manifest at root, no README/design files):
  `dist/vaultmarks-chrome-0.1.1.zip`
- Firefox package: `dist/vaultmarks-firefox-0.1.1.xpi`