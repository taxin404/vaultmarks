import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('the stylesheets keep the hidden attribute authoritative', async () => {
  for (const path of ['extension/src/library/library.css']) {
    const css = await read(path);
    assert.match(css, /\[hidden\]\s*\{[^}]*display:\s*none\s*!important/i, `${path} must force [hidden] { display: none !important }`);
  }
});

test('library has no inline script or handlers and the wiring ids exist', async () => {
  const html = await read('extension/src/library/library.html');
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/i);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  for (const id of [
    'onboarding', 'reconnect', 'sidebar', 'all', 'collections', 'search', 'list', 'empty',
    'new-bookmark', 'new-blank', 'settings', 'detail',
    'sort', 'tag-filter', 'confirm', 'confirm-heading', 'confirm-message', 'confirm-yes', 'confirm-no',
    'start-empty',
    'detail-title', 'detail-url', 'detail-description', 'detail-tags', 'detail-collection',
    'detail-collection-picker',
    'quick-add', 'quick-add-url', 'quick-add-submit', 'quick-add-cancel',
    'quick-add-collection', 'quick-add-collection-picker', 'quick-add-manual',
    'quick-add-title', 'quick-add-description', 'quick-add-status',
    'field-title', 'field-url', 'field-description', 'field-tags', 'detail-form-note',
    'detail-save', 'detail-cancel', 'detail-open', 'detail-edit', 'detail-delete',
  ]) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
});

test('collection pickers are click-to-open, with search at the top', async () => {
  const ui = await read('extension/src/lib/ui.js');
  assert.match(ui, /export function createCollectionPicker/);
  assert.match(ui, /className: 'collection-trigger'/);
  assert.match(ui, /className: 'collection-menu'/);
  assert.match(ui, /search\.focus\(\)/);
  assert.match(ui, /aria-activedescendant/);
  assert.match(ui, /function filterCollectionOptions/);

  const js = await read('extension/src/library/library.js');
  assert.match(js, /createCollectionPicker\(\{\s*root: el\('detail-collection-picker'\)/s);
  assert.match(js, /createCollectionPicker\(\{\s*root: el\('quick-add-collection-picker'\)/s);
});

test('the + opens a paste-a-link add panel with manual fallback', async () => {
  const js = await read('extension/src/library/library.js');
  assert.match(js, /function toggleQuickAdd\(\)/);
  assert.match(js, /async function onQuickAddSubmit\(event\)/);
  assert.match(js, /await fetchPageMeta\(url\)/);
  assert.match(js, /await captureActiveTab\(\)/);
  assert.match(js, /function enterQuickAddManual\(url, message\)/);
  assert.match(js, /await writeNewFile\(/);
  assert.match(js, /new-bookmark'\)\.addEventListener\('click', toggleQuickAdd\)/);
});

test('the library page is the panel by default and has the panel wiring', async () => {
  const html = await read('extension/src/library/library.html');
  assert.match(html, /<html[^>]*class="panel"/);
  for (const id of ['expand', 'open-settings', 'sidebar-header', 'search', 'new-bookmark', 'new-blank', 'save-page', 'detail-form-cover']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
});

test('the panel pins its chrome and scrolls only the list', async () => {
  const css = await read('extension/src/library/library.css');
  assert.match(css, /html\.panel \.main\s*\{[^}]*overflow:\s*hidden/i);
  assert.match(css, /html\.panel #list\s*\{[^}]*overflow-y:\s*auto/i);
});

test('long unbroken strings wrap inside a bookmark row', async () => {
  const css = await read('extension/src/library/library.css');
  assert.match(css, /\.row-title\s*\{[^}]*overflow-wrap:\s*anywhere/i);
  assert.match(css, /\.row-meta\s*\{[^}]*overflow-wrap:\s*anywhere/i);
});

test('the panel list reaches the popup bottom', async () => {
  const css = await read('extension/src/library/library.css');
  assert.match(css, /html\.panel \.main\s*\{[^}]*padding-bottom:\s*0/);
});

test('the sort control and quick-save button follow the panel palette', async () => {
  const css = await read('extension/src/library/library.css');
  assert.match(css, /\.main-head #sort\s*\{[^}]*background:\s*var\(--surface\)/);
  assert.match(css, /\.main-head #sort\s*\{[^}]*color:\s*var\(--fg\)/);
  assert.match(css, /\.main-toolbar #new-bookmark\s*\{[^}]*border-radius:\s*50%/);
});

test('the sort picker uses the panel palette', async () => {
  const css = await read('extension/src/library/library.css');
  assert.match(css, /appearance:\s*base-select/);
  assert.match(css, /::picker\(select\)\s*\{[^}]*background:\s*var\(--surface\)/);
  assert.match(css, /#sort option:checked\s*\{[^}]*color:\s*var\(--accent\)/);
});

test('the panel offers a back-to-top button', async () => {
  const html = await read('extension/src/library/library.html');
  assert.match(html, /<button[^>]*id="to-top"[^>]*aria-label="Back to top"[^>]*hidden/);
  const css = await read('extension/src/library/library.css');
  assert.match(css, /\.to-top\s*\{[^}]*position:\s*fixed/);
  assert.match(css, /\.to-top\s*\{[^}]*border-radius:\s*50%/);
});

test('the Firefox build auto-creates the store and wires Sync', async () => {
  const js = await read('extension/src/library/library.js');
  assert.match(js, /import \{[^}]*hasDirectoryPicker[^}]*\} from '\.\.\/lib\/vaultfs\.js'/s);
  assert.match(js, /import \{[^}]*readFileText[^}]*\} from '\.\.\/lib\/vaultfs\.js'/s);
  assert.match(js, /from '\.\.\/lib\/sync\.js'/);
  assert.match(js, /async function pushAll\(/);
  assert.match(js, /function promptImport\(/);
  assert.match(js, /includes\('downloads'\)/);
  assert.match(js, /from '\.\.\/lib\/persist\.js'/);
  assert.match(js, /requestPersistence\(/);
  assert.match(js, /hasDownloadsPermission\(\) && tabView/);
});

test('the Firefox popup sizes from body, not html, so its right edge is not clipped', async () => {
  const css = await read('extension/src/library/library.css');
  assert.match(css, /html\.panel body\s*\{[^}]*width:\s*780px/i);
  assert.match(css, /html\.panel body\s*\{[^}]*height:\s*600px/i);
});

test('Firefox first run asks for the vault folder and imports it', async () => {
  const js = await read('extension/src/library/library.js');
  assert.match(js, /function pickMarkdownEntries\(/);
  assert.match(js, /async function setupFromFolder\(/);
  assert.match(js, /async function startEmpty\(/);
  assert.match(js, /el\('start-empty'\)\.addEventListener\('click'/);
});
