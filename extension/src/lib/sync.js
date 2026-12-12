// Firefox cannot write into a user-picked folder, so notes live in OPFS and
// cross the gap in two explicit steps: Push (write .md files into the browser's
// downloads folder, which the user points at their vault) and Import (read a
// real vault folder back in).
import { parseNote } from './markdown.js';
import { normalizeUrl } from './notes.js';
import { api } from './webext.js';

const ILLEGAL = /[|"*?:<>]/g;
// C0/C1 controls and invisible format characters (soft hyphen, zero-width
// space, word joiner, bidi marks, line/paragraph separators, BOM) that Firefox
// rejects in download filenames.
const CONTROL = /[\p{Cc}\p{Cf}\u200b-\u200f\u2028\u2029]/gu;
const MAX_SEGMENT = 120;

function truncatePoints(value, max) {
  const points = Array.from(value);
  return points.length <= max ? value : points.slice(0, max).join('');
}

// downloads.download() rejects Windows-illegal characters, control characters,
// and path components that start with a dot or end with a dot/space, so every
// segment is normalised before it leaves the extension. The `.md` suffix is
// preserved and the cap applies to the stem, so a long title never loses its
// extension.
export function sanitizeSegment(name) {
  let out = String(name ?? '')
    .replace(CONTROL, '-')
    .replace(ILLEGAL, '-')
    .replace(/\\/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  out = out.replace(/^\.+/, '').replace(/[. ]+$/g, '');

  const suffix = /\.md$/i.test(out) ? out.slice(-3) : '';
  let stem = suffix ? out.slice(0, -3) : out;
  stem = stem.replace(/[. ]+$/g, '');
  if (Array.from(stem).length + suffix.length > MAX_SEGMENT) {
    stem = truncatePoints(stem, MAX_SEGMENT - suffix.length).replace(/[. ]+$/g, '');
  }
  const result = stem + suffix;
  return result === '' || result === suffix ? 'untitled' : result;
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
  const used = new Set();
  for (let index = 0; index < list.length; index += 1) {
    const note = list[index];
    try {
      const text = await readText(note.key);
      let filename = sanitizePath(note.key);
      if (used.has(filename.toLowerCase())) filename = uniqueDownloadName(filename, used);
      used.add(filename.toLowerCase());
      await download({ filename, text });
      pushed += 1;
    } catch (error) {
      failed.push({ key: note.key, error });
    }
    if (onProgress) onProgress(index + 1, list.length);
  }
  return { pushed, failed };
}

// Two different note keys can sanitize to the same filename (A:B.md and A*B.md
// both become A-B.md). Keep them apart so Push never overwrites within a batch.
function uniqueDownloadName(filename, used) {
  const stem = filename.replace(/\.md$/i, '');
  for (let n = 2; n < 10000; n += 1) {
    const candidate = `${stem} (${n}).md`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
  return filename;
}

// entries: [{ path, text }] from a <input webkitdirectory> read. The first path
// segment is the folder the user selected, so it is dropped. A note whose URL is
// already known is skipped; new notes are written verbatim.
export async function importNotes(entries, { hasUrl, write } = {}) {
  let added = 0;
  let skipped = 0;
  const addedUrls = new Set();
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
    const urlKey = note?.url ? normalizeUrl(note.url) : '';
    if (
      urlKey !== '' &&
      (addedUrls.has(urlKey) || (typeof hasUrl === 'function' && hasUrl(note.url)))
    ) {
      skipped += 1;
      continue;
    }
    try {
      await write(dir, base, entry.text);
      added += 1;
      if (urlKey !== '') addedUrls.add(urlKey);
    } catch {
      skipped += 1;
    }
  }
  return { added, skipped };
}