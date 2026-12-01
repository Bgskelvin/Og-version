/* =====================================================================
   fonts.js — loads fonts copied into the app (main/fonts.js) so canvas
   text can use them. Template texts name a font by key:
     'sans' | 'serif' | 'script'  basic fonts (from the computer)
     'f:<id>'                     a font copied into PlaygroundBooth
   An app font is added to the page as CSS family "pbf-<id>" (regular 400,
   bold 700 when the font has one; otherwise the browser makes it bold).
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

// Load every app font a template's texts use (before drawing it)
export function loadTemplateFonts(tpl) {
  const keys = [...new Set(((tpl && tpl.texts) || []).map(t => t.font).filter(isAppFont))];
  return Promise.all(keys.map(loadAppFont));
}
