/* =====================================================================
   fonts.js — loads template fonts before canvas text is drawn. Template
   texts name a font by key:
     'sans' | 'serif' | 'elegant' | 'script'  built-in fonts (styles/fonts)
     'f:<id>'  a font copied into PlaygroundBooth (main/fonts.js), added to
               the page as CSS family "pbf-<id>" (regular 400, bold 700 when
               the font has one; otherwise the browser makes it bold).
   A font that can't be loaded falls back to the default (template-render.js
   fontStack), so the template still draws.
   ===================================================================== */
export const isAppFont = key => typeof key === 'string' && key.startsWith('f:');
export const appFontFamily = key => 'pbf-' + key.slice(2).replace(/[^a-z0-9_-]/gi, '');

const loading = new Map(); // key → Promise<{ id, family } | null>

// Load one app font (once). Resolves to its info, or null if it can't be loaded.
export function loadAppFont(key) {
  if (!isAppFont(key)) return Promise.resolve(null);
  if (!loading.has(key))
    loading.set(
      key,
      (async () => {
        if (typeof api === 'undefined' || !api.getFont) return null;
        const f = await api.getFont(key.slice(2));
        if (!f || !f.regular) return null;
        const family = appFontFamily(key);
        const faces = [new FontFace(family, f.regular, { weight: '400' })];
        if (f.boldData) faces.push(new FontFace(family, f.boldData, { weight: '700' }));
        for (const face of faces) document.fonts.add(await face.load());
        return { id: f.id, family: f.family };
      })().catch(e => {
        console.warn(`Font ${key} could not be loaded: ${e.message}`);
        loading.delete(key); // try again next time
        return null;
      }),
    );
  return loading.get(key);
}

// The built-in font files (canvas only uses a font after it is loaded). Regular & bold, once.
let builtIn = null;
export function loadBuiltInFonts(families) {
  if (!builtIn && typeof document !== 'undefined' && document.fonts)
    builtIn = Promise.all(
      families.flatMap(f => [400, 700].map(w => document.fonts.load(`${w} 40px "${f}"`).catch(() => []))),
    );
  return builtIn || Promise.resolve();
}

// Load every font a template's texts use (before drawing it). builtInFamilies: from template-render.js.
export function loadTemplateFonts(tpl, builtInFamilies = []) {
  const keys = [...new Set(((tpl && tpl.texts) || []).map(t => t.font).filter(isAppFont))];
  return Promise.all([loadBuiltInFonts(builtInFamilies), ...keys.map(loadAppFont)]);
}
