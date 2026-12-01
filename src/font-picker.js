/* =====================================================================
   font-picker.js — font choice for template text (template editor → Text).
   One list with a search box:
     Basic                    built-in fonts 'sans' | 'serif' | 'elegant' | 'script'
     Added to PlaygroundBooth fonts already copied into the app ('f:<id>')
     On this laptop           installed fonts; choosing one copies it into
                              the app first (main/fonts.js), so prints look
                              the same on every computer
   plus "Upload font file" (.ttf, .otf, .woff, .woff2).
   Each name is shown in its own font.
   ===================================================================== */
import { FONT_NAMES, TEMPLATE_FONTS, fontStack } from './template-render.js';
import { isAppFont, loadAppFont } from './fonts.js';
import { $ } from './state.js';
import { flash } from './app.js';

const MAX_MB = 40; // same limit as main/fonts.js
const SHOW_MAX = 120; // laptop fonts shown at once (search finds the rest)

let appFonts = []; // [{ id, family, source, bold }]
let systemFonts = null; // [family] (read once, when the list is first opened)
let current = 'sans';
let currentFamily = ''; // the font's name, kept in the text (fallback on other computers)
let onPick = () => {};
let busy = false;

const keyOf = f => 'f:' + f.id;
// A font from another computer that isn't here: named, and drawn with the fallback font
export const fontName = (key, family) => {
  if (!isAppFont(key)) return FONT_NAMES[key] || FONT_NAMES.sans;
  const f = appFonts.find(x => keyOf(x) === key);
  return f ? f.family : `${family || 'Font'} (not on this computer, default font used)`;
};

// App fonts list (called when the editor opens and after adding a font)
export async function refreshAppFonts() {
  try {
    appFonts = (api.listFonts && (await api.listFonts())) || [];
  } catch (e) {
    console.warn('Font list could not be loaded: ' + e.message);
    appFonts = [];
  }
}

// The button that shows the selected text's font
export function fillFontButton(key, family) {
  current = key || 'sans';
  currentFamily = family || '';
  const name = $('teFontName');
  name.textContent = fontName(current, currentFamily);
  name.style.fontFamily = fontStack(current, currentFamily);
  if ($('teFontPicker').style.display !== 'none') fillList();
}

function row(box, label, css, active, pick, note) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'te-font-row' + (active ? ' on' : '');
  const name = document.createElement('span');
  name.className = 'te-font-sample';
  name.textContent = label;
  name.style.fontFamily = css;
  b.appendChild(name);
  if (note) {
    const n = document.createElement('span');
    n.className = 'muted';
    n.textContent = note;
    b.appendChild(n);
  }
  b.onclick = () => pick(b);
  box.appendChild(b);
  return b;
}
function heading(box, text) {
  const h = document.createElement('div');
  h.className = 'te-font-head';
  h.textContent = text;
  box.appendChild(h);
}

function fillList() {
  const box = $('teFontList'),
    q = $('teFontSearch').value.trim().toLowerCase(),
    match = name => !q || name.toLowerCase().includes(q);
  box.innerHTML = '';

  const basics = Object.entries(FONT_NAMES).filter(([, name]) => match(name));
  if (basics.length) {
    heading(box, 'Basic');
    for (const [key, name] of basics) row(box, name, TEMPLATE_FONTS[key], current === key, () => choose(key));
  }

  const added = appFonts.filter(f => match(f.family));
  if (added.length) {
    heading(box, 'Added to PlaygroundBooth');
    for (const f of added) {
      const key = keyOf(f);
      row(box, f.family, fontStack(key), current === key, () => choose(key), f.source === 'upload' ? 'uploaded' : '');
      loadAppFont(key); // the sample shows in its own font once loaded
    }
  }

  heading(box, 'On this laptop');
  if (systemFonts === null) {
    const wait = document.createElement('div');
    wait.className = 'te-font-empty muted';
    wait.textContent = 'Reading fonts…';
    box.appendChild(wait);
    return;
  }
  const addedFamilies = new Set(appFonts.filter(f => f.source === 'laptop').map(f => f.family));
  const list = systemFonts.filter(f => !addedFamilies.has(f) && match(f));
  for (const family of list.slice(0, SHOW_MAX))
    row(box, family, `"${family.replace(/"/g, '')}", ${TEMPLATE_FONTS.sans}`, false, b => addLaptopFont(family, b));
  const empty = document.createElement('div');
  empty.className = 'te-font-empty muted';
  if (!list.length) empty.textContent = q ? 'No laptop font matches.' : 'No other fonts found on this laptop.';
  else if (list.length > SHOW_MAX) empty.textContent = `${list.length - SHOW_MAX} more — type to search.`;
  if (empty.textContent) box.appendChild(empty);
}

async function choose(key) {
  if (isAppFont(key) && !(await loadAppFont(key))) return flash('teMsg', "This font couldn't be loaded.", true);
  current = key;
  const f = isAppFont(key) && appFonts.find(x => keyOf(x) === key);
  onPick(key, f ? f.family : '');
}

async function added(r, b) {
  if (!r || r.error) {
    if (b) fillList();
    return flash('teMsg', (r && r.error) || 'Could not add the font.', true);
  }
  await refreshAppFonts();
  const key = keyOf(r.font);
  if (!(await loadAppFont(key))) {
    fillList();
    return flash('teMsg', `"${r.font.family}" can't be used (the file isn't a usable font).`, true);
  }
  flash('teMsg', `Font "${r.font.family}" added.`);
  await choose(key);
  fillList();
}

async function addLaptopFont(family, b) {
  if (busy) return;
  busy = true;
  b.disabled = true;
  b.querySelector('.te-font-sample').insertAdjacentText('afterend', ' · adding…');
  try {
    await added(await api.addSystemFont(family), b);
  } finally {
    busy = false;
  }
}

async function uploadFont(file) {
  if (!file || busy) return;
  if (!/\.(ttf|otf|woff2?)$/i.test(file.name))
    return flash('teMsg', 'Choose a font file ending in .ttf, .otf, .woff or .woff2.', true);
  if (file.size > MAX_MB * 1024 * 1024) return flash('teMsg', `The font file is too large (max ${MAX_MB} MB).`, true);
  busy = true;
  try {
    await added(await api.addFontFile(file.name, new Uint8Array(await file.arrayBuffer())));
  } finally {
    busy = false;
  }
}

async function openPicker() {
  const picker = $('teFontPicker');
  const open = picker.style.display === 'none';
  picker.style.display = open ? '' : 'none';
  $('teFontOpen').classList.toggle('on', open);
  if (!open) return;
  $('teFontSearch').value = '';
  fillList();
  if (systemFonts === null && api.listSystemFonts) {
    try {
      systemFonts = (await api.listSystemFonts()) || [];
    } catch (e) {
      console.warn('Laptop fonts could not be read: ' + e.message);
      systemFonts = [];
    }
    fillList();
  } else if (systemFonts === null) systemFonts = [];
}
export function closeFontPicker() {
  $('teFontPicker').style.display = 'none';
  $('teFontOpen').classList.remove('on');
}

// Wire up the picker (called once from template-editor.js). pick(key) applies the font to the selected text.
export function setupFontPicker(pick) {
  onPick = pick;
  closeFontPicker();
  $('teFontOpen').onclick = openPicker;
  $('teFontSearch').oninput = fillList;
  $('teFontUpload').onclick = () => $('teFontFile').click();
  $('teFontFile').onchange = e => {
    uploadFont(e.target.files[0]);
    e.target.value = '';
  };
  if (!api.addFontFile) $('teFontUpload').style.display = 'none'; // the phone demo has no font files
}
