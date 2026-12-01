/* =====================================================================
   fonts.js — fonts for template text.
   - The laptop's installed fonts are listed by reading the font folders
     (macOS / Windows) and each file's name table; no permission needed.
   - A font used in a template is COPIED into <data folder>/fonts/, so the
     template looks the same on any computer (also without that font).
     A face from a collection (.ttc) is copied as a standalone .ttf.
   - Admin can also upload a font file (.ttf, .otf, .woff, .woff2).
   Stored in <data folder>/fonts/:
     fonts.json   [{ id, family, source: 'laptop' | 'upload', files: { regular, bold? }, created }]
     <id>-regular.<ext>, <id>-bold.<ext>
   Template texts use the key 'f:<id>' (see src/template-render.js fontStack()).
   PLAYGROUNDBOOTH_FONT_DIRS (folders separated by path.delimiter) replaces the
   system font folders, for the tests.
   ===================================================================== */
const { ipcMain, app } = require('electron');
const fs = require('fs');
const path = require('path');
const { userData, readJSON, writeJSON } = require('./storage');
const log = require('./log');

const FONT_DIR = path.join(userData, 'fonts');
const listFile = path.join(FONT_DIR, 'fonts.json');
const MAX_BYTES = 40 * 1024 * 1024;
const MAX_FONTS = 200;
const EXT = /\.(ttf|otf|ttc|otc)$/i;

/* ---------- Reading font files (OpenType / TrueType "sfnt") ---------- */
const TAG = b => b.toString('latin1', 0, 4);
// Type of a font file from its first 4 bytes
function fontKind(head) {
  if (head.length < 4) return null;
  const v = head.readUInt32BE(0);
  if (v === 0x00010000 || TAG(head) === 'true') return 'ttf';
  if (TAG(head) === 'OTTO') return 'otf';
  if (TAG(head) === 'ttcf') return 'ttc';
  if (TAG(head) === 'wOFF') return 'woff';
  if (TAG(head) === 'wOF2') return 'woff2';
  return null;
}

// Reader over a Buffer or an open file: read(offset, length) → Buffer
const bufferReader = b => (o, n) => {
  if (o < 0 || o + n > b.length) throw new Error('Font file is cut off.');
  return b.subarray(o, o + n);
};
function fileReader(fd, size) {
  return (o, n) => {
    if (o < 0 || o + n > size) throw new Error('Font file is cut off.');
    const b = Buffer.alloc(n);
    fs.readSync(fd, b, 0, n, o);
    return b;
  };
}

// Offsets of each face's table directory (one for .ttf/.otf, several for .ttc)
function faceOffsets(read) {
  const head = read(0, 12);
  const kind = fontKind(head);
  if (kind === 'ttf' || kind === 'otf') return [0];
  if (kind !== 'ttc') return [];
  const n = Math.min(head.readUInt32BE(8), 64);
  const list = read(12, n * 4);
  return Array.from({ length: n }, (_, i) => list.readUInt32BE(i * 4));
}
function tableDirectory(read, offset) {
  const numTables = read(offset + 4, 2).readUInt16BE(0);
  if (!numTables || numTables > 100) throw new Error('Not a font file.');
  const dir = read(offset + 12, numTables * 16);
  const tables = {};
  for (let i = 0; i < numTables; i++) {
    const r = dir.subarray(i * 16, i * 16 + 16);
    tables[TAG(r)] = { checksum: r.readUInt32BE(4), offset: r.readUInt32BE(8), length: r.readUInt32BE(12) };
  }
  return { sfntVersion: read(offset, 4), tables };
}
function decodeName(raw, platform) {
  if (platform === 0 || platform === 3) {
    let s = '';
    for (let i = 0; i + 1 < raw.length; i += 2) s += String.fromCharCode(raw.readUInt16BE(i));
    return s;
  }
  return raw.toString('latin1');
}
// Family, style, weight & italic of one face
function faceInfo(read, offset) {
  const { tables } = tableDirectory(read, offset);
  const nameT = tables.name;
  if (!nameT) throw new Error('Font has no names.');
  const t = read(nameT.offset, nameT.length);
  const count = t.readUInt16BE(2),
    strings = t.readUInt16BE(4);
  const found = {};
  for (let i = 0; i < count; i++) {
    const r = 6 + i * 12;
    if (r + 12 > t.length) break;
    const platform = t.readUInt16BE(r),
      encoding = t.readUInt16BE(r + 2),
      lang = t.readUInt16BE(r + 4),
      id = t.readUInt16BE(r + 6),
      len = t.readUInt16BE(r + 8),
      off = t.readUInt16BE(r + 10);
    if (![1, 2, 4, 6, 16, 17].includes(id)) continue;
    if (platform === 3 && ![0, 1, 10].includes(encoding)) continue;
    if (platform === 1 && encoding !== 0) continue;
    // Prefer Windows English, then any Windows / Unicode, then Mac
    const rank = platform === 3 ? (lang === 0x409 ? 3 : 2) : platform === 0 ? 2 : 1;
    if (found[id] && found[id].rank >= rank) continue;
    const start = strings + off;
    if (start + len > t.length) continue;
    const value = decodeName(t.subarray(start, start + len), platform)
      .replace(/\0/g, '')
      .trim();
    if (value) found[id] = { rank, value };
  }
  const v = id => (found[id] ? found[id].value : '');
  let weight = 400,
    italic = false;
  if (tables['OS/2'] && tables['OS/2'].length >= 64) {
    const os2 = read(tables['OS/2'].offset, 64);
    weight = os2.readUInt16BE(4) || 400;
    italic = !!(os2.readUInt16BE(62) & 1);
  }
  const style = v(17) || v(2) || 'Regular';
  if (/italic|oblique/i.test(style)) italic = true;
  return { family: v(16) || v(1), style, full: v(4), postscript: v(6), weight, italic };
}

// One face as a standalone .ttf/.otf file (faces inside a .ttc share tables; this copies the ones it uses)
function extractFace(buffer, offset) {
  if (offset === 0 && fontKind(buffer) !== 'ttc') return buffer;
  const read = bufferReader(buffer);
  const { sfntVersion, tables } = tableDirectory(read, offset);
  const tags = Object.keys(tables).sort();
  const n = tags.length;
  let pos = 12 + n * 16;
  const parts = [];
  const dir = Buffer.alloc(12 + n * 16);
  sfntVersion.copy(dir, 0);
  dir.writeUInt16BE(n, 4);
  const pow = 2 ** Math.floor(Math.log2(n));
  dir.writeUInt16BE(pow * 16, 6);
  dir.writeUInt16BE(Math.log2(pow), 8);
  dir.writeUInt16BE(n * 16 - pow * 16, 10);
  tags.forEach((tag, i) => {
    const tb = tables[tag];
    const data = read(tb.offset, tb.length);
    const r = 12 + i * 16;
    dir.write(tag, r, 4, 'latin1');
    dir.writeUInt32BE(tb.checksum, r + 4);
    dir.writeUInt32BE(pos, r + 8);
    dir.writeUInt32BE(tb.length, r + 12);
    const padded = Buffer.alloc(Math.ceil(tb.length / 4) * 4);
    data.copy(padded);
    parts.push(padded);
    pos += padded.length;
  });
  return Buffer.concat([dir, ...parts]);
}

/* ---------- The laptop's fonts ---------- */
function systemFontDirs() {
  if (process.env.PLAYGROUNDBOOTH_FONT_DIRS) return process.env.PLAYGROUNDBOOTH_FONT_DIRS.split(path.delimiter);
  const home = app.getPath('home');
  if (process.platform === 'darwin')
    return [
      '/System/Library/Fonts',
      '/System/Library/Fonts/Supplemental',
      '/Library/Fonts',
      path.join(home, 'Library', 'Fonts'),
    ];
  if (process.platform === 'win32') {
    const win = process.env.WINDIR || 'C:\\Windows';
    const local = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
    return [path.join(win, 'Fonts'), path.join(local, 'Microsoft', 'Windows', 'Fonts')];
  }
  return ['/usr/share/fonts', '/usr/local/share/fonts', path.join(home, '.fonts')];
}
function fontFiles(dir, depth = 0, out = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out; // this folder doesn't exist on this computer
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory() && depth < 2) fontFiles(p, depth + 1, out);
    else if (e.isFile() && EXT.test(e.name)) out.push(p);
  }
  return out;
}
let systemCache = null; // { families: Map<family, faces[]> }
function scanSystemFonts() {
  if (systemCache) return systemCache;
  const families = new Map(),
    seen = new Set();
  let bad = 0;
  const started = Date.now();
  for (const dir of systemFontDirs())
    for (const file of fontFiles(dir)) {
      if (seen.has(file.toLowerCase())) continue;
      seen.add(file.toLowerCase());
      let fd;
      try {
        fd = fs.openSync(file, 'r');
        const size = fs.fstatSync(fd).size;
        if (size > MAX_BYTES) continue;
        const read = fileReader(fd, size);
        for (const offset of faceOffsets(read)) {
          const f = faceInfo(read, offset);
          // Names starting with "." are hidden system fonts (macOS)
          if (!f.family || f.family.startsWith('.')) continue;
          if (!families.has(f.family)) families.set(f.family, []);
          families.get(f.family).push({ ...f, file, offset });
        }
      } catch {
        bad++; // damaged or unusual font file: left out of the list
      } finally {
        if (fd !== undefined) fs.closeSync(fd);
      }
    }
  log.write(`Laptop fonts read: ${families.size} families (${bad} files skipped, ${Date.now() - started} ms)`);
  systemCache = { families };
  return systemCache;
}
// Regular = upright face closest to 400; Bold = upright face 600+ closest to 700
function pickFaces(faces) {
  const upright = faces.filter(f => !f.italic);
  const pool = upright.length ? upright : faces;
  const closest = (list, w) => [...list].sort((a, b) => Math.abs(a.weight - w) - Math.abs(b.weight - w))[0];
  const regular = closest(pool, 400);
  const bolds = pool.filter(f => f.weight >= 600 && f !== regular);
  return { regular, bold: bolds.length ? closest(bolds, 700) : null };
}

/* ---------- The app's copied fonts ---------- */
const safeId = id =>
  String(id || '')
    .replace(/[^a-z0-9_-]/gi, '')
    .slice(0, 40);
const listFonts = () => {
  const d = readJSON(listFile, []);
  return Array.isArray(d)
    ? d.filter(x => x && x.id && x.files && fs.existsSync(path.join(FONT_DIR, path.basename(x.files.regular))))
    : [];
};
const saveList = d => {
  fs.mkdirSync(FONT_DIR, { recursive: true });
  writeJSON(listFile, d);
};
const cleanFamily = name =>
  String(name || '')
    // eslint-disable-next-line no-control-regex -- on purpose: removes control characters from font names
    .replace(/[\u0000-\u001f"\\]/g, '')
    .trim()
    .slice(0, 60);
const newId = () => 'font' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const publicFont = f => ({ id: f.id, family: f.family, source: f.source, bold: !!f.files.bold });

function storeFont(family, source, faces) {
  const d = listFonts();
  if (d.length >= MAX_FONTS) return { error: `You already have ${MAX_FONTS} fonts.` };
  const id = newId(),
    files = {};
  fs.mkdirSync(FONT_DIR, { recursive: true });
  for (const [kind, face] of Object.entries(faces)) {
    if (!face) continue;
    const name = `${id}-${kind}.${face.ext}`;
    fs.writeFileSync(path.join(FONT_DIR, name), face.bytes);
    files[kind] = name;
  }
  const item = { id, family, source, files, created: Date.now() };
  d.push(item);
  saveList(d);
  log.write(`Font added (${source}): "${family}"${files.bold ? ' + bold' : ''}`);
  return { ok: true, font: publicFont(item) };
}

// Copy a laptop font family into the app (once; the same family again returns the copy)
function addSystemFont(family) {
  const existing = listFonts().find(f => f.source === 'laptop' && f.family === family);
  if (existing) return { ok: true, font: publicFont(existing) };
  const faces = scanSystemFonts().families.get(family);
  if (!faces) return { error: 'This font was not found on this computer.' };
  const { regular, bold } = pickFaces(faces);
  const copy = face => {
    if (!face) return null;
    const bytes = extractFace(fs.readFileSync(face.file), face.offset);
    return { bytes, ext: TAG(bytes) === 'OTTO' ? 'otf' : 'ttf' };
  };
  return storeFont(cleanFamily(family), 'laptop', { regular: copy(regular), bold: copy(bold) });
}

// An uploaded font file
function addFontFile(fileName, bytes) {
  const b = Buffer.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []));
  if (!b.length) return { error: 'The font file is empty.' };
  if (b.length > MAX_BYTES) return { error: 'The font file is too large (max 40 MB).' };
  const kind = fontKind(b);
  if (!kind) return { error: 'This is not a font file. Use .ttf, .otf, .woff or .woff2.' };
  let family,
    data = b,
    ext = kind;
  if (kind === 'woff' || kind === 'woff2') {
    family = path.basename(String(fileName || ''), path.extname(String(fileName || '')));
  } else {
    try {
      const read = bufferReader(b);
      const offset = faceOffsets(read)[0];
      family = faceInfo(read, offset).family;
      data = extractFace(b, offset);
      ext = TAG(data) === 'OTTO' ? 'otf' : 'ttf';
    } catch (e) {
      return { error: "This font file can't be read: " + e.message };
    }
  }
  family = cleanFamily(family) || 'Font ' + (listFonts().length + 1);
  return storeFont(family, 'upload', { regular: { bytes: data, ext } });
}

function getFont(id) {
  const item = listFonts().find(x => x.id === safeId(id));
  if (!item) return null;
  const read = f => (f ? new Uint8Array(fs.readFileSync(path.join(FONT_DIR, path.basename(f)))) : null);
  try {
    return { ...publicFont(item), regular: read(item.files.regular), boldData: read(item.files.bold) };
  } catch {
    return null;
  }
}

function register() {
  ipcMain.handle('list-fonts', () => listFonts().map(publicFont));
  ipcMain.handle('list-system-fonts', () => {
    try {
      return [...scanSystemFonts().families.keys()].sort((a, b) => a.localeCompare(b));
    } catch (e) {
      log.write('Laptop fonts could not be read: ' + e.message);
      return [];
    }
  });
  ipcMain.handle('add-system-font', (e, family) => {
    try {
      return addSystemFont(String(family || ''));
    } catch (err) {
      return { error: err.message };
    }
  });
  ipcMain.handle('add-font-file', (e, name, bytes) => {
    try {
      return addFontFile(name, bytes);
    } catch (err) {
      return { error: err.message };
    }
  });
  ipcMain.handle('get-font', (e, id) => getFont(id));
}

module.exports = { register, listFonts, faceInfo, extractFace, bufferReader, faceOffsets, FONT_DIR };
