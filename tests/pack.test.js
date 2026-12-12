import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromiumManifest, firefoxManifest } from '../scripts/manifest.mjs';

const base = JSON.parse(await readFile(new URL('../extension/manifest.json', import.meta.url), 'utf8'));

test('the chromium manifest is unchanged', () => {
  assert.deepEqual(chromiumManifest(base), base);
});

test('the firefox manifest swaps permissions and adds a permanent gecko id', () => {
  const m = firefoxManifest(base);
  assert.deepEqual(m.permissions, ['activeTab', 'scripting', 'storage', 'downloads']);
  assert.deepEqual(m.browser_specific_settings.gecko, {
    id: 'vaultmarks@taxin404',
    strict_min_version: '115.0',
    data_collection_permissions: { required: ['none'] },
  });
  assert.equal(m.manifest_version, 3);
  assert.equal(m.action.default_popup, 'src/library/library.html');
  assert.equal(m.permissions.includes('favicon'), false);
});