import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeSegment, sanitizePath, pushNotes, importNotes } from '../extension/src/lib/sync.js';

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
test('sanitizeSegment keeps the .md suffix when a title hits the length cap', () => {
  const out = sanitizeSegment(`${'x'.repeat(200)}.md`);
  assert.ok(out.length <= 120, `length ${out.length}`);
  assert.ok(out.endsWith('.md'), out.slice(-10));
  assert.equal(out, `${'x'.repeat(117)}.md`);
});

test('sanitizeSegment does not split a surrogate pair when truncating', () => {
  const out = sanitizeSegment(`${'😀'.repeat(200)}.md`);
  assert.ok(out.endsWith('.md'));
  assert.ok([...out].length <= 120);
  assert.ok(!/[\uD800-\uDBFF]$/.test(out.replace(/\.md$/, '')), 'lone high surrogate');
});

test('pushNotes disambiguates notes that sanitize to the same filename', async () => {
  const calls = [];
  const result = await pushNotes([{ key: 'A:B.md' }, { key: 'A*B.md' }], {
    readText: async () => 'x',
    download: async ({ filename }) => {
      calls.push(filename);
    },
  });
  assert.equal(result.pushed, 2);
  assert.deepEqual(calls, ['A-B.md', 'A-B (2).md']);
});

test('sanitizeSegment strips Unicode format characters Firefox rejects', () => {
  assert.equal(sanitizeSegment('a\u00adb\u200bc\u2060d.md'), 'a-b-c-d.md');
});

test('importNotes dedupes two files with the same URL in one batch', async () => {
  const written = [];
  const result = await importNotes(
    [
      { path: 'v/my/a.md', text: NOTE('https://same.example') },
      { path: 'v/my/b.md', text: NOTE('https://same.example') },
    ],
    {
      hasUrl: () => false,
      write: async (dir, base) => {
        written.push(base);
      },
    },
  );
  assert.deepEqual(written, ['a']);
  assert.deepEqual(result, { added: 1, skipped: 1 });
});
