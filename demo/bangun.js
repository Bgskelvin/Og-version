/* =====================================================================
   demo/bangun.js — membuat PlaygroundBooth versi DEMO untuk HP (folder demo/web)
     npm run demo:bangun   → buat folder demo/web
     npm run demo:lihat    → buka demo di komputer ini (http://localhost:8080)
     npm run demo:pasang   → bangun + unggah ke Cloudflare (link untuk HP)
   Kode aplikasi asli (src/, styles/) disalin apa adanya. Bagian Mac
   diganti demo/api-demo.js. Tidak ada kunci/password yang ikut disalin.
   ===================================================================== */
const fs = require('fs');
const path = require('path');

const AKAR = path.join(__dirname, '..');
const KELUAR = path.join(__dirname, 'web');

function salinFolder(dari, ke) {
  fs.mkdirSync(ke, { recursive: true });
  for (const f of fs.readdirSync(dari, { withFileTypes: true })) {
    if (f.name.startsWith('.')) continue;
    const a = path.join(dari, f.name),
      b = path.join(ke, f.name);
    if (f.isDirectory()) salinFolder(a, b);
    else fs.copyFileSync(a, b);
  }
}

// vh/vw → ukuran tampilan demo (lihat "Ukuran tampilan di HP landscape" di api-demo.js)
const ubahVhVw = t =>
  t.replace(/(^|[^\w.-])(\d*\.?\d+)(vh|vw)\b/g, (m, a, n, u) => `${a}calc(${n} * var(--${u}, 1${u}))`);

/* Album.html di demo = tampilan yang sama dengan aplikasi: bagian main/album.js yang hanya membuat
   HTML (TEXT, list, escapeHtml, albumHtml, CLIENT_JS) disalin jadi window.PB_ALBUM(data).
   Bagian yang membaca file (albumData, writeAlbum) tidak ikut. */
function albumBrowser() {
  const src = fs.readFileSync(path.join(AKAR, 'main', 'album.js'), 'utf8');
  const potong = (dari, sampai) => {
    const a = src.indexOf(dari),
      b = src.indexOf(sampai, a);
    if (a < 0 || b < 0) throw new Error(`Tidak menemukan bagian ini di main/album.js: ${dari} … ${sampai}`);
    return src.slice(a, b);
  };
  return (
    '/* Dibuat oleh demo/bangun.js dari main/album.js — jangan diubah di sini */\n(function () {\n' +
    potong('const TEXT = {', '// Relative link') +
    potong('const escapeHtml', '/* Write <event>/Album.html') +
    'window.PB_ALBUM = albumHtml;\n})();\n'
  );
}

function bangun() {
  fs.rmSync(KELUAR, { recursive: true, force: true });
  fs.mkdirSync(KELUAR, { recursive: true });
  salinFolder(path.join(AKAR, 'src'), path.join(KELUAR, 'src'));
  salinFolder(path.join(AKAR, 'styles'), path.join(KELUAR, 'styles'));
  for (const f of fs.readdirSync(path.join(KELUAR, 'styles'))) {
    if (!f.endsWith('.css')) continue; // styles/fonts: file huruf, disalin apa adanya
    const p = path.join(KELUAR, 'styles', f);
    let css = ubahVhVw(fs.readFileSync(p, 'utf8'));
    // Editor foto bertumpuk hanya di HP tegak (di HP landscape tampilannya selebar layar booth)
    const LAMA = '@media (max-width: 900px), (orientation: portrait) {';
    if (f === 'photobooth.css') {
      if (!css.includes(LAMA)) throw new Error('Tidak menemukan bagian ini di styles/photobooth.css: ' + LAMA);
      css = css.replace(LAMA, '@media (orientation: portrait) {');
    }
    fs.writeFileSync(p, css);
  }
  for (const f of ['api-demo.js', 'demo.css', 'contoh-unduh.html', 'album-view.html', 'ikon-180.png', 'ikon-512.png'])
    fs.copyFileSync(path.join(__dirname, f), path.join(KELUAR, f));
  fs.writeFileSync(path.join(KELUAR, 'album-demo.js'), albumBrowser());

  let html = fs.readFileSync(path.join(AKAR, 'index.html'), 'utf8');
  const ganti = (lama, baru) => {
    if (!html.includes(lama)) throw new Error('Tidak menemukan bagian ini di index.html: ' + lama);
    html = html.replace(lama, baru);
  };
  ganti(
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">\n' +
      '<meta name="robots" content="noindex">\n' +
      '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n' +
      '<meta name="apple-mobile-web-app-status-bar-style" content="default">\n<meta name="apple-mobile-web-app-title" content="PlaygroundBooth">\n' +
      '<meta name="theme-color" content="#f5f5f7">\n<link rel="manifest" href="manifest.json">\n<link rel="apple-touch-icon" href="ikon-180.png">',
  );
  ganti('<title>PlaygroundBooth</title>', '<title>PlaygroundBooth Demo</title>');
  // Seluruh tampilan dibungkus supaya bisa diperkecil di HP landscape
  html = html.replace(/<body>\n/, '<body>\n<div id="skala">\n');
  ganti(
    '<script type="module" src="src/start.js"></script>',
    '</div>\n<script type="module" src="src/start.js"></script>',
  );
  html = html.replace(/style="([^"]*)"/g, (m, isi) => `style="${ubahVhVw(isi)}"`);
  ganti(
    '<link rel="stylesheet" href="styles/photobooth.css" />',
    '<link rel="stylesheet" href="styles/photobooth.css" />\n<link rel="stylesheet" href="demo.css" />',
  );
  ganti(
    '<script type="module" src="src/start.js"></script>',
    '<script src="album-demo.js"></script>\n<script src="api-demo.js"></script>\n<script type="module" src="src/start.js"></script>',
  );
  fs.writeFileSync(path.join(KELUAR, 'index.html'), html);

  fs.writeFileSync(
    path.join(KELUAR, 'manifest.json'),
    JSON.stringify(
      {
        name: 'PlaygroundBooth Demo',
        short_name: 'PlaygroundBooth',
        start_url: './',
        scope: './',
        display: 'fullscreen',
        orientation: 'any',
        background_color: '#f5f5f7',
        theme_color: '#f5f5f7',
        icons: [
          { src: 'ikon-180.png', sizes: '180x180', type: 'image/png' },
          { src: 'ikon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      null,
      2,
    ),
  );
  // Header keamanan untuk Cloudflare (file _headers dibaca otomatis oleh Workers Static Assets)
  fs.writeFileSync(
    path.join(KELUAR, '_headers'),
    [
      '/*',
      '  X-Robots-Tag: noindex',
      '  Referrer-Policy: no-referrer',
      '  X-Content-Type-Options: nosniff',
      '  Permissions-Policy: camera=(self), microphone=(self)',
      '',
    ].join('\n'),
  );
  const n = (function hitung(d) {
    return fs
      .readdirSync(d, { withFileTypes: true })
      .reduce((s, f) => s + (f.isDirectory() ? hitung(path.join(d, f.name)) : 1), 0);
  })(KELUAR);
  console.log(`✓ Demo dibuat di demo/web (${n} file)`);
}

// Server kecil untuk mencoba demo di komputer ini (localhost boleh memakai kamera)
function lihat(port = 8080) {
  const http = require('http');
  const JENIS = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.png': 'image/png',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.ttf': 'font/ttf',
    '.txt': 'text/plain; charset=utf-8',
  };
  http
    .createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(KELUAR, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
      if (!f.startsWith(KELUAR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
        res.writeHead(404);
        return res.end('Tidak ada');
      }
      res.writeHead(200, { 'Content-Type': JENIS[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    })
    .listen(port, () => console.log(`Demo jalan di http://localhost:${port}  (tekan Ctrl+C untuk berhenti)`));
}

if (require.main === module) {
  bangun();
  if (process.argv.includes('--lihat')) lihat(Number(process.env.PORT) || 8080);
}
module.exports = { bangun, lihat, KELUAR };
