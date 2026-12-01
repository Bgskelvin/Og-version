/* =====================================================================
   filter-settings.js — Admin → Photo booth settings → Photo filters.
   The app's filter collection (3D LUT .cube files), shown as cards with a
   sample photo: add files (button, several at once, or drop them on the
   page), delete one (press twice). Guests choose from these filters on the
   Edit photo page (photobooth.js); no filters = no Filter tab for guests.
   The files themselves live in main/filter.js.
   ===================================================================== */
import { applyLut, sampleFilterPhoto, loadLut, forgetLut } from './lut.js';
import { $ } from './state.js';
import { flash } from './app.js';

const MAX_MB = 20; // same limits as main/filter.js
const MAX_FILTERS = 50;

let deleteArmed = null;
let fillTurn = 0;

const icon = name => `<svg class="i"><use href="#${name}" /></svg>`;

export async function fillFilterSettings() {
  const turn = ++fillTurn; // the newer call wins
  let items = [];
  try {
    items = (api.listFilters && (await api.listFilters())) || [];
  } catch (e) {
    console.warn('Filter list could not be loaded: ' + e.message);
  }
  const prepared = await Promise.all(items.map(f => loadLut(f.id)));
  if (turn !== fillTurn) return;
  deleteArmed = null;
  $('filterCount').textContent = items.length ? `${items.length} of ${MAX_FILTERS}` : '';
  const box = $('filterList');
  box.innerHTML = '';
  const sample = sampleFilterPhoto();

  // "Original" card first, so every filter can be compared with the unfiltered photo
  if (items.length) box.appendChild(card(applyLut(sample, null, 0, 360), 'Original', 'No filter', 'fl-card fl-plain'));
  for (const [i, f] of items.entries()) {
    const item = prepared[i];
    const c = card(
      applyLut(sample, item ? item.lut : null, item ? 1 : 0, 360),
      f.name,
      item ? `LUT ${f.size}³` : "Can't be read",
      'fl-card filter-row',
    );
    c.dataset.filter = f.id;
    const del = document.createElement('button');
    del.className = 'fl-del';
    del.setAttribute('aria-label', `Delete filter ${f.name}`);
    del.innerHTML = icon('i-trash');
    del.onclick = () => deleteFilter(f, del);
    c.appendChild(del);
    box.appendChild(c);
  }

  const add = document.createElement('button');
  add.id = 'btnFilterAdd';
  add.className = 'fl-add';
  add.innerHTML = `<span class="fl-add-ic">${icon('i-plus')}</span><b>Add filter</b><span class="muted">.cube files</span>`;
  add.onclick = () => $('filterFile').click();
  if (items.length >= MAX_FILTERS) add.disabled = true;
  box.appendChild(add);

  if (!items.length) {
    const empty = document.createElement('div');
    empty.className = 'fl-empty muted';
    empty.textContent = 'No filters yet. Guests see their photos without a filter until you add one.';
    box.appendChild(empty);
  }
}

function card(canvas, name, detail, cls) {
  const c = document.createElement('div');
  c.className = cls;
  canvas.className = 'fl-img';
  const info = document.createElement('div');
  info.className = 'fl-info';
  info.innerHTML = '<b></b><span class="muted"></span>';
  info.querySelector('b').textContent = name;
  info.querySelector('span').textContent = detail;
  c.append(canvas, info);
  return c;
}

async function deleteFilter(f, btn) {
  if (deleteArmed !== f.id) {
    // press twice to confirm
    deleteArmed = f.id;
    btn.classList.add('armed');
    btn.textContent = 'Delete?';
    setTimeout(() => {
      if (deleteArmed === f.id) {
        deleteArmed = null;
        btn.classList.remove('armed');
        btn.innerHTML = icon('i-trash');
      }
    }, 3000);
    return;
  }
  deleteArmed = null;
  const r = await api.deleteFilter(f.id);
  if (!r || r.error) return flash('filterMsg', (r && r.error) || 'Could not delete the filter.', true);
  forgetLut(f.id);
  flash('filterMsg', `Filter "${f.name}" deleted.`);
  fillFilterSettings();
}

// One or more files (button or drop). Each file is checked on its own; the message sums it up.
async function addFilters(files) {
  const list = [...(files || [])];
  if (!list.length) return;
  const added = [],
    problems = [];
  for (const file of list) {
    if (!/\.cube$/i.test(file.name)) {
      problems.push(`${file.name}: not a .cube file`);
      continue;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      problems.push(`${file.name}: too large (max ${MAX_MB} MB)`);
      continue;
    }
    const r = await api.addFilter(file.name, new Uint8Array(await file.arrayBuffer()));
    if (!r || r.error) problems.push(`${file.name}: ${(r && r.error) || 'could not be added'}`);
    else added.push(r.filter.name);
  }
  if (problems.length) {
    const single = problems.length === 1 && !added.length && /not a \.cube/.test(problems[0]);
    const text = single ? 'Choose a filter file ending in .cube (3D LUT).' : problems.join(' · ');
    flash('filterMsg', (added.length ? `Added ${added.length}. ` : '') + text, true);
  } else flash('filterMsg', added.length === 1 ? `Filter "${added[0]}" added.` : `${added.length} filters added.`);
  fillFilterSettings();
}

// Wire up this feature's buttons (called once from start.js)
export function setupFilterSettings() {
  $('filterFile').onchange = e => {
    addFilters(e.target.files);
    e.target.value = '';
  };
  // Drop .cube files anywhere on the Photo booth settings page
  const page = $('setphoto');
  page.addEventListener('dragover', e => {
    if (![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    $('filterList').classList.add('drop');
  });
  page.addEventListener('dragleave', e => {
    if (!page.contains(e.relatedTarget)) $('filterList').classList.remove('drop');
  });
  page.addEventListener('drop', e => {
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    $('filterList').classList.remove('drop');
    addFilters(e.dataTransfer.files);
  });
}
