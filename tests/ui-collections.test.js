import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectionOptions, filterCollectionOptions, visibleCollectionOptions } from '../src/lib/ui.js';

test('collection options show the full nested path', () => {
  const index = {
    collections: [
      {
        path: 'Entertainment',
        name: 'Entertainment',
        children: [
          { path: 'Entertainment/Anime & Series', name: 'Anime & Series', children: [] },
          { path: 'Entertainment/Music', name: 'Music', children: [] },
        ],
      },
      { path: 'Learning', name: 'Learning', children: [] },
    ],
  };

  assert.deepEqual(collectionOptions(index), [
    { value: '', label: 'Unfiled' },
    { value: 'Entertainment', label: 'Entertainment' },
    { value: 'Entertainment/Anime & Series', label: 'Entertainment/Anime & Series' },
    { value: 'Entertainment/Music', label: 'Entertainment/Music' },
    { value: 'Learning', label: 'Learning' },
  ]);
  assert.deepEqual(collectionOptions(null), [{ value: '', label: 'Unfiled' }]);
});

test('collection search matches paths case-insensitively', () => {
  const options = collectionOptions({
    collections: [
      {
        path: 'Entertainment',
        name: 'Entertainment',
        children: [{ path: 'Entertainment/Music', name: 'Music', children: [] }],
      },
      { path: 'Development', name: 'Development', children: [] },
    ],
  });

  assert.deepEqual(filterCollectionOptions(options, 'MUSIC'), [
    { value: 'Entertainment/Music', label: 'Entertainment/Music' },
  ]);
  assert.deepEqual(filterCollectionOptions(options, '  development  '), [
    { value: 'Development', label: 'Development' },
  ]);
  assert.deepEqual(filterCollectionOptions(options, ''), options);
  assert.deepEqual(filterCollectionOptions(options, 'nothing'), []);
});

test('collection search never changes the current choice', () => {
  const options = collectionOptions({
    collections: [
      {
        path: 'Entertainment',
        name: 'Entertainment',
        children: [{ path: 'Entertainment/Music', name: 'Music', children: [] }],
      },
      { path: 'Learning', name: 'Learning', children: [] },
    ],
  });

  // The current collection is pinned above the matches so the select keeps
  // its value while the list is narrowed.
  assert.deepEqual(visibleCollectionOptions(options, 'Learning', 'music'), [
    { value: 'Learning', label: 'Learning' },
    { value: 'Entertainment/Music', label: 'Entertainment/Music' },
  ]);
  assert.deepEqual(visibleCollectionOptions(options, '', 'music'), [
    { value: '', label: 'Unfiled' },
    { value: 'Entertainment/Music', label: 'Entertainment/Music' },
  ]);
  // A match that is already selected is not repeated.
  assert.deepEqual(visibleCollectionOptions(options, 'Entertainment/Music', 'music'), [
    { value: 'Entertainment/Music', label: 'Entertainment/Music' },
  ]);
});
