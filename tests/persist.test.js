import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requestPersistence, isPersisted } from '../extension/src/lib/persist.js';

test('requestPersistence asks the browser and returns its answer', async () => {
  let asked = false;
  const nav = {
    storage: {
      persist: async () => {
        asked = true;
        return true;
      },
    },
  };
  assert.equal(await requestPersistence(nav), true);
  assert.equal(asked, true);
});

test('requestPersistence is false when the browser cannot persist', async () => {
  assert.equal(await requestPersistence({}), false);
  assert.equal(await requestPersistence({ storage: {} }), false);
});

test('requestPersistence swallows a rejected request', async () => {
  const nav = { storage: { persist: async () => { throw new Error('denied'); } } };
  assert.equal(await requestPersistence(nav), false);
});

test('isPersisted reports the browser value, defaulting to false', async () => {
  assert.equal(await isPersisted({ storage: { persisted: async () => true } }), true);
  assert.equal(await isPersisted({ storage: { persisted: async () => false } }), false);
  assert.equal(await isPersisted({}), false);
});