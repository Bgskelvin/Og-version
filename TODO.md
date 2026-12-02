# Daftar pekerjaan PlaygroundBooth

Diperbarui: 2 Desember 2026 (setelah v1.15.0). Centang `[x]` kalau sudah selesai, atau minta Claude memperbaruinya.

## A. Yang perlu Gusvin lakukan sendiri

Ini tidak bisa dikerjakan Claude karena butuh alat asli, akun, atau keputusan Gusvin.

### Coba di aplikasi asli (sebelum acara)

- [ ] **Instruksi sebelum sesi** (v1.13.0): buka pesan, quiz, dan foto. Kartu instruksi muncul, "I'm ready" menutupnya, lalu Mulai memulai sesi.
- [ ] **Tombol Stop merah** saat merekam pesan.
- [ ] **Filter foto** (v1.13.0): Admin → Photo booth settings → Photo filters → tambah file `.cube`. Coba pilih filter itu di Edit foto sebagai tamu. Tanpa filter, tab Filter tidak muncul.
- [ ] **Huruf template** (v1.14.0): Edit template → Text → Font. Coba satu huruf bawaan, satu huruf laptop, dan satu file huruf yang di-upload. Huruf di hasil foto harus sama dengan di editor.
- [ ] **Editor template** (v1.15.0): isi Event date di halaman couple, lalu cek tanggal di foto. Coba juga foto contoh, garis aman cetak, Duplicate, dan "Unsaved changes" (tinggalkan editor tanpa Save).
- [ ] **Printer asli** (DNP / printer foto): cetak 4×6, strip 2 per lembar, QR di foto cetak, dan "Retry failed".
- [ ] **Kamera Sony A6700 asli** di Mac: live view, foto, rekam. Sesudah itu Claude mengerjakan `fix/sony-0x8210`.
- [ ] **Sony di Windows**: pasang driver USB (`sdk/sony windows/Driver.zip`), lalu coba kamera asli.
- [ ] **Lumix**: cari tahu kenapa kamera sempat terputus (16 Nov, kode 0x40003). Cek Auto Power Off dan kabel.

### Siapkan untuk acara

- [ ] **Kunci QR di Mac**: salin `cloud/.hasil-pasang.json` dari Windows ke Mac, lalu Admin → "Load from setup".
- [ ] **Buat installer acara dari `main`**: Mac `npm run build:mac`; Windows dari GitHub (tag `v1.15.0`, tab Actions → Installer Windows → Artifacts).
- [ ] Di Mac: pasang PlaygroundBooth baru (Leura.app lama di Applications masih 1.1.0, boleh dihapus).

### Keputusan

- [ ] **PR #26 `feature/demo-print`**: isinya sudah masuk ke `feature/demo-all-features` (v1.15.1). Tutup PR #26 di GitHub (tombol Close, tanpa merge).
- [ ] **Keamanan Admin** (`feature/admin-security`): sedang ditunda. Wajib sebelum aplikasi dijual. Kapan dikerjakan?
- [ ] **Folder rekaman bawaan** masih `Documents/VideoboothRecordings`. Mau diganti ke `Documents/PlaygroundBooth`?
- [ ] **Project claude.ai** masih bernama "Leura side project". Ganti nama kalau mau.

## B. Pekerjaan kode berikutnya (tinggal minta Claude)

Urutan = saran prioritas. Satu baris = satu branch.

1. [ ] `fix/sony-0x8210`: perbaikan kamera Sony. **Wajib sebelum acara pertama** dan butuh A6700 tersambung.
2. [ ] `feature/admin-security`: buka Admin dengan ketuk pojok 5x, PIN 6 angka di layar, wajib ganti `1234`, kunci sementara setelah salah 5x, Admin terkunci sendiri setelah 2 menit, kode pemulihan. **Wajib sebelum dijual.**
3. [ ] `feature/template-photo-count`: template dengan **1, 2, 3, atau 4 foto** (saat ini selalu 4). Sesi foto tamu ikut menyesuaikan.
4. [ ] `feature/template-undo`: tombol **Undo** (batalkan langkah terakhir) di editor template.
5. [ ] `feature/frame-detect-boxes`: **deteksi otomatis kotak foto** dari lubang transparan di frame PNG (desain dari Canva).
6. [ ] `feature/template-text-tools`: teks rata kiri/kanan, jarak antar huruf, geser tepat dengan tombol panah, kotak menempel ke kotak lain.
7. [ ] `feature/template-rotate`: kotak foto dan teks bisa dimiringkan (gaya polaroid).
8. [ ] `feature/lumix-live-view`: live view Lumix lebih lancar di Windows (ukur 640×480 / 960×720 / 1280×960).
9. [ ] `chore/actions-node24`: perbarui GitHub Actions (`actions/checkout`, `setup-node`, `upload-artifact`) yang masih memakai Node 20. GitHub sudah memberi peringatan.
10. [ ] `refactor/…`: ganti nama dan komentar bahasa Indonesia di kode lama ke bahasa Inggris, sedikit demi sedikit.

## Sudah selesai (terbaru)

- v1.15.1 (2 Des): demo HP dengan semua fitur menyala (petunjuk sesi, cetak disimulasikan, 4 filter contoh, upload huruf template, Album), dipasang ke demo.playgroundbooth.workers.dev.
- v1.15.0 (2 Des): editor template dirapikan (di dalam kertas, tanggal acara, perubahan tidak hilang, foto contoh, garis aman cetak, Duplicate).
- v1.14.0 (1 Des): huruf template dari laptop, upload huruf, dan 4 huruf bawaan.
- v1.13.0 (1 Des): instruksi sebelum sesi, tombol Stop merah, filter foto dari Photo booth settings.
