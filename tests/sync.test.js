import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeSegment, sanitizePath, pushNotes, importNotes } from '../src/lib/sync.js';

const NOTE = (url) =>
  ['---', `url: "${url}"`, 'tags:', '  - "bookmarks"', '---', '', 'Body.', ''].join('\n');

test('sanitizeSegment maps download-illegal characters and trims dots/spaces', () => {
  assert.equal(sanitizeSegment('a:b*c?'), 'a-b-c-');
  assert.equal(sanitizeSegment('  name. . '), 'name');
  assert.equal(sanitizeSegment('..hidden'), 'hidden');
  assert.equal(sanitizeSegment(''), 'untitled');
});

test('sanitizePath keeps collection folders and drops traversal segments', () => {
  assert.equal(sanitizePath('Work/Two notes.md'), 'Work/Two notes.md');
  assert.equal(sanitizePath('a/b:c/../d.md'), 'a/b-c/d.md');
});

test('pushNotes downloads every note as a sanitized .md path', async () => {
  const notes = [{ key: 'Alpha.md' }, { key: 'Work/Two: notes?.md' }];
  const calls = [];
  const result = await pushNotes(notes, {
    readText: async (key) => `body:${key}`,
    download: async ({ filename, text }) => {
      calls.push({ filename, text });
    },
  });

  assert.equal(result.pushed, 2);
  assert.deepEqual(calls.map((call) => call.filename), ['Alpha.md', 'Work/Two- notes-.md']);
  assert.equal(calls[1].text, 'body:Work/Two: notes?.md');
});

test('importNotes strips the chosen folder and skips known URLs and non-md files', async () => {
  const entries = [
    { path: 'myvault/Alpha.md', text: NOTE('https://alpha.example') },
    { path: 'myvault/Work/beta.md', text: NOTE('https://beta.example') },
    { path: 'myvault/sub/gamma.txt', text: 'nope' },
    { path: 'myvault/dup.md', text: NOTE('https://alpha.example') },
  ];
  const written = [];
  const result = await importNotes(entries, {
    hasUrl: (url) => url === 'https://alpha.example',
    write: async (dir, base, text) => {
      written.push([dir, base, text]);
    },
  });

  assert.deepEqual(written, [['Work', 'beta', NOTE('https://beta.example')]]);
  assert.deepEqual(result, { added: 1, skipped: 3 });
});

test('importNotes imports a flat note at the store root', async () => {
  const written = [];
  const result = await importNotes([{ path: 'myvault/Alpha.md', text: NOTE('https://alpha.example') }], {
    hasUrl: () => false,
    write: async (dir, base, text) => {
      written.push([dir, base, text]);
    },
  });

  assert.deepEqual(written, [['', 'Alpha', NOTE('https://alpha.example')]]);
  assert.deepEqual(result, { added: 1, skipped: 0 });
});