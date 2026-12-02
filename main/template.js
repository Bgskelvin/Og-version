/* =====================================================================
   template.js — Photo Booth photo design templates (per couple)
   Stored in <data folder>/templates/<id>/:
     template.json   size, background color, positions of photos 1-4, texts,
                     QR position for prints (qr: only on printed photos, not the digital file)
     background.png/jpg  background image (optional, from Canva/Photoshop)
     frame.png           transparent PNG drawn over the photos (optional)
   ===================================================================== */
const { ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');
const { userData, readJSON, writeJSON } = require('./storage');
const log = require('./log');

const templatesDir = path.join(userData, 'templates');
const SIZES = {
  // output size in pixels (300 dpi)
  '4r-portrait': { W: 1200, H: 1800, name: '4R portrait (4×6)' },
  '4r-landscape': { W: 1800, H: 1200, name: '4R landscape (6×4)' },
  strip: { W: 600, H: 1800, name: 'Strip 2×6' },
  square: { W: 1200, H: 1200, name: 'Square' },
};
const MAX_IMAGE = 25 * 1024 * 1024; // size limit for uploaded image files
const FONTS = ['sans', 'serif', 'elegant', 'script']; // built-in fonts (styles/fonts); 'f:<id>' = a font copied into the app (main/fonts.js)
const APP_FONT = /^f:[a-z0-9_-]{1,40}$/i;
const RATIOS = ['3:2', '4:3', '16:9', '1:1', '4:5', '3:4', '2:3']; // photo box ratio (width:height)
const IMAGES = ['background', 'frame'];

const number = (v, lo, hi, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
const color = (v, d) => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? v : d);
// Font name: no control characters, quotes or backslashes (it goes into a CSS font list)
const cleanFontName = v =>
  String(v)
    // eslint-disable-next-line no-control-regex -- on purpose: removes control characters
    .replace(/[\u0000-\u001f"\\]/g, '')
    .trim()
    .slice(0, 60);

// Clean the data from the editor so it is always valid
function cleanTemplate(t) {
  const size = SIZES[t.size] ? t.size : '4r-portrait';
  const { W, H } = SIZES[size];
  const slots = (Array.isArray(t.slots) ? t.slots : []).slice(0, 4).map(s => {
    const w = number(s.w, 40, W, W / 2),
      h = number(s.h, 40, H, H / 4);
    return {
      // On the paper: a box past the edge would be cut off on the print
      x: number(s.x, 0, W - w, 0),
      y: number(s.y, 0, H - h, 0),
      w,
      h,
      r: number(s.r, 0, 200, 8),
    };
  });
  while (slots.length < 4) slots.push({ x: 40, y: 40 + slots.length * 60, w: W / 3, h: H / 6, r: 8 });
  const texts = (Array.isArray(t.texts) ? t.texts : []).slice(0, 12).map((x, i) => ({
    id: String(x.id || 't' + i).slice(0, 20),
    text: String(x.text || '').slice(0, 120),
    x: number(x.x, 0, W, W / 2),
    y: number(x.y, 0, H, H / 2),
    size: number(x.size, 10, 400, 60),
    color: color(x.color, '#1D1D1F'),
    font: FONTS.includes(x.font) || APP_FONT.test(String(x.font || '')) ? x.font : 'sans',
    // Name of an app font: used if the copied font isn't on another computer (src/template-render.js fontStack)
    ...(APP_FONT.test(String(x.font || '')) && x.fontFamily ? { fontFamily: cleanFontName(x.fontFamily) } : {}),
    bold: !!x.bold,
  }));
  // QR on printed photos only (main/print.js). Square, top-left corner + side, in template pixels.
  // Smallest side 120 px = 1 cm at 300 dpi; below that phones struggle to read it.
  const q = t.qr && typeof t.qr === 'object' ? t.qr : null;
  const qrSize = q ? number(q.size, 120, Math.min(W, H) / 2, 180) : 0;
  const qr = q
    ? {
        enabled: q.enabled !== false,
        size: Math.round(qrSize),
        x: Math.round(number(q.x, 0, W - qrSize, W - qrSize - 40)),
        y: Math.round(number(q.y, 0, H - qrSize, H - qrSize - 40)),
      }
    : null;
  return {
    id:
      String(t.id || 'tpl' + Date.now())
        .replace(/[^a-z0-9_-]/gi, '')
        .slice(0, 40) || 'tpl' + Date.now(),
    coupleId: String(t.coupleId || ''),
    name:
      String(t.name || '')
        .trim()
        .slice(0, 60) || 'Untitled template',
    size,
    W,
    H,
    backgroundColor: color(t.backgroundColor, '#FFFFFF'),
    ratio: RATIOS.includes(t.ratio) ? t.ratio : null,
    // No photo filter per template (v1.13.0): guests choose from the app's filters (main/filter.js).
    // Older templates' filter / filterStrength / guestPicksFilter are dropped when saved again.
    slots,
    texts,
    qr,
  };
}

const folder = id => path.join(templatesDir, id);
const imageType = bytes =>
  bytes[0] === 0x89 && bytes[1] === 0x50 ? 'png' : bytes[0] === 0xff && bytes[1] === 0xd8 ? 'jpg' : null;
function dataUrl(file) {
  try {
    const b = fs.readFileSync(file);
    return `data:image/${file.endsWith('.png') ? 'png' : 'jpeg'};base64,${b.toString('base64')}`;
  } catch {
    return null;
  }
}
function findImage(id, base) {
  for (const ext of ['png', 'jpg']) {
    const f = path.join(folder(id), `${base}.${ext}`);
    if (fs.existsSync(f)) return f;
  }
  return null;
}
function deleteImage(id, base) {
  for (const ext of ['png', 'jpg']) {
    try {
      fs.unlinkSync(path.join(folder(id), `${base}.${ext}`));
    } catch {
      /* there is no image in that format */
    }
  }
}

// Templates for one couple, with their images (as data URLs)
function listTemplates(coupleId) {
  let ids;
  try {
    ids = fs.readdirSync(templatesDir);
  } catch {
    return [];
  }
  const out = [];
  for (const id of ids) {
    const t = readJSON(path.join(folder(id), 'template.json'), null);
    if (!t || (coupleId && t.coupleId !== coupleId)) continue;
    const background = findImage(id, 'background'),
      frame = findImage(id, 'frame');
    out.push({ ...t, backgroundUrl: background && dataUrl(background), frameUrl: frame && dataUrl(frame) });
  }
  return out.sort((a, b) => (a.created || 0) - (b.created || 0));
}

// Number of templates per couple (without loading images), for the couple list in Admin
function countTemplates() {
  const n = {};
  let ids;
  try {
    ids = fs.readdirSync(templatesDir);
  } catch {
    return n;
  }
  for (const id of ids) {
    const t = readJSON(path.join(folder(id), 'template.json'), null);
    if (t && t.coupleId) n[t.coupleId] = (n[t.coupleId] || 0) + 1;
  }
  return n;
}
// Called when a couple is deleted so its templates aren't left behind
function deleteCoupleTemplates(coupleId) {
  if (!coupleId) return 0;
  let ids;
  let n = 0;
  try {
    ids = fs.readdirSync(templatesDir);
  } catch {
    return 0;
  }
  for (const id of ids) {
    const t = readJSON(path.join(folder(id), 'template.json'), null);
    if (t && t.coupleId === coupleId) {
      try {
        fs.rmSync(folder(id), { recursive: true, force: true });
        n++;
      } catch (e) {
        log.warn(`Template ${id} could not be deleted: ${e.message}`);
      }
    }
  }
  return n;
}

function register() {
  ipcMain.handle('template-sizes', () => SIZES);
  ipcMain.handle('count-templates', () => countTemplates());
  ipcMain.handle('list-templates', (e, coupleId) => listTemplates(coupleId));

  // images: { background, frame } — each a Uint8Array (replace), null (delete), or missing (keep)
  ipcMain.handle('save-template', (e, input, images = {}) => {
    try {
      if (!input || !input.coupleId) return { error: 'No couple selected.' };
      const t = cleanTemplate(input);
      const old = readJSON(path.join(folder(t.id), 'template.json'), null);
      t.created = (old && old.created) || Date.now();
      t.changed = Date.now();
      fs.mkdirSync(folder(t.id), { recursive: true });
      for (const base of IMAGES) {
        if (!(base in images)) continue;
        deleteImage(t.id, base);
        if (images[base] === null) continue;
        const bytes = Buffer.from(images[base]);
        if (bytes.length > MAX_IMAGE) return { error: 'The image is too large (max 25 MB).' };
        const ext = imageType(bytes);
        if (!ext) return { error: 'The image must be a PNG or JPG.' };
        if (base === 'frame' && ext !== 'png')
          return { error: 'The frame must be a PNG so the photo areas can be transparent.' };
        fs.writeFileSync(path.join(folder(t.id), `${base}.${ext}`), bytes);
      }
      writeJSON(path.join(folder(t.id), 'template.json'), t);
      return { ok: true, template: listTemplates(t.coupleId).find(x => x.id === t.id) };
    } catch (err) {
      console.log('Could not save the template: ' + err.message);
      return { error: err.message };
    }
  });

  // A copy of a template (same couple, its images too), named "<name> (copy)"
  ipcMain.handle('duplicate-template', (e, id) => {
    const clean = String(id || '').replace(/[^a-z0-9_-]/gi, '');
    const src = clean && readJSON(path.join(folder(clean), 'template.json'), null);
    if (!src) return { error: 'Template not found.' };
    try {
      const now = Date.now();
      const copy = cleanTemplate({ ...src, id: 'tpl' + now.toString(36) + Math.random().toString(36).slice(2, 6) });
      copy.name = (src.name.slice(0, 53) + ' (copy)').trim();
      copy.created = now;
      copy.changed = now;
      fs.mkdirSync(folder(copy.id), { recursive: true });
      for (const base of IMAGES) {
        const img = findImage(clean, base);
        if (img) fs.copyFileSync(img, path.join(folder(copy.id), path.basename(img)));
      }
      writeJSON(path.join(folder(copy.id), 'template.json'), copy);
      log.write(`Template duplicated: "${src.name}" → "${copy.name}"`);
      return { ok: true, template: listTemplates(copy.coupleId).find(x => x.id === copy.id) };
    } catch (err) {
      console.log('Could not duplicate the template: ' + err.message);
      return { error: err.message };
    }
  });

  ipcMain.handle('delete-template', (e, id) => {
    const clean = String(id || '').replace(/[^a-z0-9_-]/gi, '');
    if (!clean) return { error: 'Template not found.' };
    try {
      fs.rmSync(folder(clean), { recursive: true, force: true });
      return { ok: true };
    } catch (err) {
      return { error: err.message };
    }
  });
}

module.exports = { register, listTemplates, cleanTemplate, countTemplates, deleteCoupleTemplates, SIZES };
