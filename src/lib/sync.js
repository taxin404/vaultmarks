// Firefox cannot write into a user-picked folder, so notes live in OPFS and
// cross the gap in two explicit steps: Push (write .md files into the browser's
// downloads folder, which the user points at their vault) and Import (read a
// real vault folder back in).
import { parseNote } from './markdown.js';
import { api } from './webext.js';

const ILLEGAL = /[|"*?:<>]/g;
const CONTROL = /[\u0000-\u001f\u007f]/g;
const MAX_SEGMENT = 120;

// downloads.download() rejects Windows-illegal characters, control characters,
// and path components that start with a dot or end with a dot/space, so every
// segment is normalised before it leaves the extension.
export function sanitizeSegment(name) {
  let out = String(name ?? '')
    .replace(CONTROL, '-')
    .replace(ILLEGAL, '-')
    .replace(/\\/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  out = out.replace(/^\.+/, '').replace(/[. ]+$/g, '');
  if (out.length > MAX_SEGMENT) out = out.slice(0, MAX_SEGMENT).replace(/[. ]+$/g, '');
  return out === '' ? 'untitled' : out;
}

export function sanitizePath(path) {
  return String(path ?? '')
    .split('/')
    .filter((segment) => segment !== '' && segment !== '.' && segment !== '..')
    .map(sanitizeSegment)
    .join('/');
}

// Writes one note through downloads.download(). Kept separate from pushNotes so
// the loop stays unit-testable without a browser.
export async function downloadMarkdown({ filename, text }) {
  const blob = new Blob([text], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  try {
    await api.downloads.download({ url, filename, conflictAction: 'overwrite', saveAs: false });
  } finally {
    // Give the download manager time to read the blob before the URL is freed.
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}

export async function pushNotes(notes, { readText, download, onProgress } = {}) {
  let pushed = 0;
  const failed = [];
  const list = notes ?? [];
  for (let index = 0; index < list.length; index += 1) {
    const note = list[index];
    try {
      const text = await readText(note.key);
      await download({ filename: sanitizePath(note.key), text });
      pushed += 1;
    } catch (error) {
      failed.push({ key: note.key, error });
    }
    if (onProgress) onProgress(index + 1, list.length);
  }
  return { pushed, failed };
}

// entries: [{ path, text }] from a <input webkitdirectory> read. The first path
// segment is the folder the user selected, so it is dropped. A note whose URL is
// already known is skipped; new notes are written verbatim.
export async function importNotes(entries, { hasUrl, write } = {}) {
  let added = 0;
  let skipped = 0;
  for (const entry of entries ?? []) {
    const segments = String(entry.path ?? '')
      .split('/')
      .filter((segment) => segment !== '');
    if (segments.length > 1) segments.shift();
    const name = segments.pop() ?? '';
    if (!/\.md$/i.test(name)) {
      skipped += 1;
      continue;
    }
    if (segments.some((segment) => segment.startsWith('.'))) {
      skipped += 1;
      continue;
    }
    const dir = segments.join('/');
    const base = name.replace(/\.md$/i, '');
    const { note } = parseNote(entry.text, { key: [dir, name].filter(Boolean).join('/') });
    if (note?.url && typeof hasUrl === 'function' && hasUrl(note.url)) {
      skipped += 1;
      continue;
    }
    try {
      await write(dir, base, entry.text);
      added += 1;
    } catch {
      skipped += 1;
    }
  }
  return { added, skipped };
}