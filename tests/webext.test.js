import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('webext exports a promise-based api chosen from browser ?? chrome', async () => {
  const src = await read('extension/src/lib/webext.js');
  assert.match(src, /globalThis\.browser\s*\?\?\s*globalThis\.chrome/);
  assert.match(src, /export const api/);
});

for (const file of ['extension/src/lib/settings.js', 'extension/src/lib/ui.js', 'extension/src/lib/capture.js']) {
  test(`${file} imports the shim and calls api.* only`, async () => {
    const src = await read(file);
    assert.match(src, /import \{ api \} from '\.\/webext\.js'/);
    assert.doesNotMatch(src, /\bchrome\./);
  });
}

test('library.js imports the shim and calls api.* only', async () => {
  const src = await read('extension/src/library/library.js');
  assert.match(src, /import \{ api \} from '\.\.\/lib\/webext\.js'/);
  assert.doesNotMatch(src, /\bchrome\./);
});