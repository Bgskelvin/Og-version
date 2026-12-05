/* =====================================================================
   uji-demo.js — uji PlaygroundBooth versi DEMO untuk HP (npm run uji:demo)
   Membangun demo/web, menjalankannya di server kecil, lalu membukanya di
   Chromium dengan ukuran layar HP dan kamera/mic palsu bawaan Chromium.
   Alur: Start → nama → Kirim pesan → Photo booth → Admin → Riwayat → buka ulang.
   ===================================================================== */
const path = require('path');
const fs = require('fs');
let playwright;
try {
  playwright = require('playwright');
} catch {
  console.log('Playwright belum terpasang: npm i -D playwright');
  process.exit(1);
}
const { cek, hasil } = require('./bantu');
const { bangun, KELUAR } = require('../demo/bangun');

async function main() {
  bangun();
  // Server kecil (localhost boleh memakai kamera)
  const http = require('http');
  // Server demo (demo/server.mjs) dengan R2 tiruan, untuk QR demo
  const { default: serverDemo } = await import('../demo/server.mjs');
  const R2 = new Map();
  const bucket = {
    get: async k => (R2.has(k) ? { body: R2.get(k).data, customMetadata: R2.get(k).meta, uploaded: new Date() } : null),
    head: async k => (R2.has(k) ? { key: k } : null),
    put: async (k, v, o) => {
      R2.set(k, { data: Buffer.from(v), meta: (o && o.customMetadata) || {} });
    },
  };
  const server = http.createServer(async (req, res) => {
    if (/^\/(u|f|i|d)\//.test(req.url)) {
      const isi = [];
      for await (const c of req) isi.push(c);
      const r = await serverDemo.fetch(
        new Request('http://' + req.headers.host + req.url, {
          method: req.method,
          headers: req.headers,
          body: isi.length ? Buffer.concat(isi) : undefined,
        }),
        { FOTO: bucket, ASSETS: { fetch: async () => new Response('aset') } },
        {},
      );
      res.writeHead(r.status, Object.fromEntries(r.headers));
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(KELUAR, path.normalize(p));
    if (!f.startsWith(KELUAR) || !fs.existsSync(f)) {
      res.writeHead(404);
      return res.end();
    }
    const jenis = {
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.png': 'image/png',
      '.json': 'application/json',
    }[path.extname(f)];
    res.writeHead(200, { 'Content-Type': jenis || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  const URL_DEMO = `http://localhost:${server.address().port}/`;

  const browser = await playwright.chromium.launch({
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    permissions: ['camera', 'microphone'],
  });
  const pg = await ctx.newPage();
  await pg.addInitScript(() => {
    window.DEMO_QR_UJI = true;
  });
  const errors = [];
  pg.on('pageerror', e => errors.push(e.message));
  const tunggu = ms => pg.waitForTimeout(ms);
  const tungguLayar = (id, ms = 20000) => pg.waitForSelector('#' + id + '.on', { timeout: ms });
  const layar = () => pg.evaluate(() => document.querySelector('.screen.on').id);
  await pg.goto(URL_DEMO);
  await tunggu(1500);

  console.log('\n▶ Demo terbuka di HP');
  cek((await layar()) === 'start', 'halaman Start tampil');
  cek(await pg.isVisible('.demo-tanda'), 'tanda DEMO tampil di pojok');
  cek(
    await pg.evaluate(() => {
      const b = document.getElementById('btnStart').getBoundingClientRect();
      return b.left >= 0 && b.right <= innerWidth;
    }),
    'tombol Start muat di lebar layar HP',
  );
  cek(
    await pg.evaluate(
      () => !!(__playgroundbooth.state.mediaStream && __playgroundbooth.state.mediaStream.getVideoTracks().length),
    ),
    'kamera HP terbuka',
  );

  console.log('\n▶ Kirim pesan');
  await pg.click('#btnStart');
  await tungguLayar('name');
  await pg.fill('#nameInput', 'Budi');
  await pg.press('#nameInput', 'Enter');
  await tungguLayar('home');
  await tunggu(800); // the menu takes no taps while it animates in after the name page
  await pg.click('#btnToMessage');
  await pg.click('#guideReady'); // instructions open with the page (on in the demo), then Start
  await pg.click('#btnMessageStart');
  await tunggu(5000);
  await pg.click('#btnFinish');
  await tungguLayar('thanks');
  cek(/Budi/.test(await pg.textContent('#thanksName')), 'Terima kasih menyapa nama tamu');

  console.log('\n▶ Photo booth');
  await pg.click('#thanks');
  await tungguLayar('home');
  await pg.click('#btnToPhoto');
  await pg.click('#guideReady');
  await pg.click('#pbStart');
  await pg.waitForSelector('#pbFinish', { state: 'visible', timeout: 45000 });
  await pg.click('#pbFinish');
  await tunggu(600);
  cek(await pg.isVisible('#peTabs [data-tab="filter"]'), 'tab Filter tampil (filter contoh demo)');
  await pg.click('#peTabs [data-tab="filter"]');
  await tunggu(300);
  cek((await pg.locator('#peFilters > *').count()) >= 5, 'Normal + 4 filter contoh bisa dipilih tamu');
  await pg.click('#peDone');
  await tungguLayar('printCopies');
  cek(true, 'cetak foto menyala: tamu memilih jumlah cetak');
  await pg.click('#pcPlus');
  await pg.click('#pcPrint');
  await tungguLayar('thanks');
  cek(await pg.isVisible('#thanksPhoto'), 'hasil foto tampil');
  cek(
    await pg.evaluate(() => {
      const r = document.getElementById('thanksPhoto').getBoundingClientRect();
      return r.width > 0 && r.right <= innerWidth + 1;
    }),
    'hasil foto muat di layar HP',
  );
  await pg.click('#thanks');
  await tungguLayar('home');
  await pg.click('#btnGuestDone');
  await tungguLayar('guestQr');
  cek(
    await pg.evaluate(() => {
      const q = document.getElementById('qrCanvas').getBoundingClientRect();
      return q.width > 150 && q.right <= innerWidth + 1;
    }),
    '"Selesai & ambil QR" membuka QR yang muat di layar HP',
  );
  const linkQR = await pg.textContent('#qrLink');
  cek(
    /\/f\/[A-Za-z0-9]{12}\?b=en$/.test(linkQR),
    'QR berisi link unduh demo (layar tamu English → halaman unduh English)',
    linkQR,
  );
  await tunggu(1500);
  const kodeQR = linkQR.split('/f/')[1].split('?')[0];
  cek(
    R2.has('demo/' + kodeQR + '.jpg') && R2.get('demo/' + kodeQR + '.jpg').data[0] === 0xff,
    'foto hasil terkirim ke server demo (folder demo/)',
  );
  const halUnduh = await (await fetch(URL_DEMO + 'f/' + kodeQR)).text();
  cek(
    halUnduh.includes('/i/' + kodeQR) && halUnduh.includes('PLAYGROUNDBOOTH'),
    'halaman unduh asli PlaygroundBooth menampilkan foto itu',
  );
  cek(
    (await fetch(URL_DEMO + 'u/' + 'BukanJPEG1234', { method: 'PUT', body: 'halo' })).status === 415,
    'server demo menolak file yang bukan foto JPEG',
  );
  cek(
    (
      await fetch(URL_DEMO + 'u/' + 'DariLuar12345', {
        method: 'PUT',
        headers: { origin: 'https://situs-lain.com' },
        body: Buffer.from([0xff, 0xd8, 0xff, 1]),
      })
    ).status === 403,
    'server demo menolak unggahan dari situs lain',
  );
  R2.set('foto/RahasiaAsli123.jpg', { data: Buffer.from([0xff, 0xd8, 0xff]), meta: {} });
  cek(
    (await fetch(URL_DEMO + 'i/RahasiaAsli123')).status === 404,
    'foto booth asli (folder foto/) tidak bisa dibuka dari demo',
  );
  const sesi = await pg.evaluate(() => api.getSessions());
  cek(
    sesi.length === 2 &&
      sesi.some(s => s.label === 'message' && s.guest === 'Budi') &&
      sesi.some(s => s.label === 'photo'),
    'pesan & foto tersimpan di HP',
    sesi.map(s => s.label),
  );
  cek(sesi.find(s => s.label === 'photo').prints === 2, 'jumlah cetak (2) tercatat di sesi foto', sesi);

  console.log('\n▶ Admin');
  await pg.click('#btnGuestQrDone');
  await tungguLayar('start');
  await pg.evaluate(() => __playgroundbooth.show('home'));
  await tungguLayar('home');
  await tunggu(800); // the menu takes no taps while it animates in after Start
  await pg.click('#btnAdminOpen');
  await tunggu(300);
  cek(/admin/.test(await pg.textContent('.demo-petunjuk')), 'petunjuk login demo tampil');
  await pg.fill('#uid', 'admin');
  await pg.fill('#pw', '1234');
  await pg.click('#btnLogin');
  await tunggu(500);
  cek(await pg.isVisible('#adminPanel'), 'login demo berhasil, Admin terbuka');

  console.log('\n▶ Tersimpan setelah halaman dibuka ulang');
  await pg.reload();
  await tunggu(1500);
  await pg.evaluate(() => __playgroundbooth.show('home'));
  await tunggu(800); // the menu takes no taps while it animates in after Start
  await pg.click('#btnAdminOpen');
  await tunggu(300);
  await pg.fill('#uid', 'admin');
  await pg.fill('#pw', '1234');
  await pg.click('#btnLogin');
  await tunggu(500);
  await pg.click('#btnHistory');
  await tungguLayar('history');
  await tunggu(800);
  cek((await pg.locator('#histList .hist-row').count()) === 2, 'Riwayat sesi berisi 2 sesi');
  await pg.locator('#histList .hist-row', { hasText: 'Message' }).click();
  await tunggu(300);
  await pg.locator('#histList button', { hasText: 'Play video' }).click();
  await tunggu(800);
  cek(
    await pg.evaluate(() => {
      const v = document.querySelector('.demo-rotate video');
      return !!v && v.src.startsWith('blob:');
    }),
    'video pesan bisa diputar dari Riwayat',
  );
  await pg.click('.demo-rotate .btn');

  console.log('\n▶ Album & huruf template');
  const album = await pg.evaluate(async () => {
    const c = await api.getCouples();
    const r = await api.createAlbum(c.activeId, {});
    const doc = document.querySelector('.demo-album iframe');
    let tab = null;
    // wait until the album script has run (its tabs get their click handler)
    for (let i = 0; i < 50 && !(tab && tab.onclick); i++) {
      await new Promise(ok => setTimeout(ok, 100));
      tab = doc.contentDocument.querySelector('.tab[data-kind="photo"]');
    }
    if (tab) tab.click(); // the album opens on the video messages; photos are on their own tab
    await new Promise(ok => setTimeout(ok, 300));
    const imgs = [...doc.contentDocument.querySelectorAll('img')].map(i => i.src);
    const st = await api.albumStatus(c.activeId);
    document.querySelector('.demo-album .btn').click();
    return { ok: r.ok, imgs, st, gone: !document.querySelector('.demo-album') };
  });
  cek(album.ok && album.imgs.some(u => u.startsWith('blob:')), 'Create album membuka album berisi foto tamu', album);
  cek(album.st.made && album.st.sessions === 2 && album.gone, 'status album tersimpan, album bisa ditutup', album);
  const huruf = fs.readFileSync(path.join(__dirname, '..', 'styles', 'fonts', 'GreatVibes.ttf'));
  const font = await pg.evaluate(
    async b => {
      const r = await api.addFontFile('Great Vibes.ttf', new Uint8Array(b));
      const bad = await api.addFontFile('bukan.ttf', new Uint8Array([1, 2, 3, 4]));
      const f = await api.getFont(r.font.id);
      return { family: r.font.family, list: await api.listFonts(), size: f.regular.length, bad: bad.error };
    },
    [...huruf],
  );
  cek(
    font.family === 'Great Vibes' && font.list.length === 1 && font.size === huruf.length && font.bad,
    'huruf upload tersimpan di HP dan bisa dipakai template (file bukan huruf ditolak)',
    font,
  );

  console.log('\n▶ Data demo from an older version (Indonesian names) is updated');
  await pg.evaluate(async () => {
    const d = await new Promise(ok => {
      const r = indexedDB.open('playgroundbooth-demo', 1);
      r.onsuccess = () => ok(r.result);
    });
    const put = (k, v) =>
      new Promise(ok => {
        const t = d.transaction('kv', 'readwrite');
        t.objectStore('kv').put(v, k);
        t.oncomplete = ok;
      });
    const couples = await window.api.getCouples();
    await put('settings', { tanyaNama: false, bahasa: 'id', pesanCountdown: 5 });
    await put('templates', [
      { id: 'tOld', coupleId: couples.activeId, nama: 'Lama', ukuran: 'persegi', slots: [], texts: [] },
    ]);
  });
  await pg.reload();
  await tunggu(1500);
  const old = await pg.evaluate(async () => {
    const s = await window.api.getSettings();
    const t = (await window.api.listTemplates()).filter(x => x.id === 'tOld');
    return { askName: s.askName, language: s.language, countdown: s.messageCountdown, tpl: t[0] };
  });
  cek(
    old.askName === false && old.language === 'id' && old.countdown === 5,
    'old demo settings kept under the new names',
    old,
  );
  cek(
    old.tpl && old.tpl.name === 'Lama' && old.tpl.size === 'square',
    'old demo template kept under the new names',
    old,
  );

  console.log('\n▶ Tidak ada error di halaman');
  cek(errors.length === 0, 'tidak ada error JavaScript', errors);

  await browser.close();
  server.close();
  const h = hasil();
  console.log(`\n${h.gagal ? '✗' : '✓'} Uji demo: ${h.lulus} lulus, ${h.gagal} gagal`);
  process.exit(h.gagal ? 1 : 0);
}
main().catch(e => {
  console.log('Uji berhenti: ' + e.message);
  process.exit(1);
});
