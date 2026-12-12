import { test } from 'node:test';
import assert from 'node:assert/strict';

// The manifest the shim will see. Chromium declares `favicon`; Firefox does not.
globalThis.browser = {
  runtime: {
    getManifest: () => ({ permissions: ['activeTab', 'scripting', 'storage'] }),
    getURL: (path) => `moz-extension://unit${path}`,
  },
};

const { faviconUrl } = await import('../extension/src/lib/ui.js');

test('faviconUrl is empty when the manifest has no favicon permission', () => {
  assert.equal(faviconUrl('https://example.com', 32), '');
});

test('faviconUrl returns the cached-favicon URL when the permission is granted', () => {
  globalThis.browser.runtime.getManifest = () => ({ permissions: ['favicon'] });
  assert.match(
    faviconUrl('https://example.com', 32),
    /_favicon\/\?pageUrl=https%3A%2F%2Fexample\.com&size=32$/,
  );
});