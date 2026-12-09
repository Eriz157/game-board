# Panduan memasang relay MainBareng (Cloudflare Workers, gratis)

Relay ini membuat semua HP dan laptop tersambung lewat satu server, jadi tidak ada lagi jaringan
yang memblokir sambungan langsung. Tidak butuh kartu pembayaran untuk paket Workers Free.

## 1. Siapkan
1. Pasang Node.js (versi LTS) dari https://nodejs.org
2. Buat akun Cloudflare di https://dash.cloudflare.com/sign-up (cukup email).

## 2. Isi alamat situs Anda
Buka `wrangler.toml` di folder ini, lalu ganti baris:

    ALLOWED_ORIGINS = "https://NAMAANDA.github.io"

dengan alamat GitHub Pages Anda (hanya bagian depan, tanpa garis miring di akhir dan tanpa nama repo).
Contoh: `https://rizo.github.io`. Ini membuat relay hanya melayani situs Anda.

## 3. Deploy
Buka terminal di folder `relay` ini, lalu jalankan:

    npx wrangler login
    npx wrangler deploy

- `login` membuka browser, klik Allow.
- Saat deploy pertama, Cloudflare mungkin meminta Anda memilih nama subdomain workers.dev. Pilih nama bebas.
- Hasil akhirnya menampilkan alamat seperti `https://mainbareng-relay.NAMA.workers.dev`.

Tes: buka alamat itu di browser. Harus muncul tulisan "MainBareng relay aktif".

## 4. Hubungkan ke game
Buka `config.js` (di folder utama MainBareng, bukan di folder relay), ubah menjadi:

    window.RELAY_URL = 'wss://mainbareng-relay.NAMA.workers.dev';

Perhatikan: awalannya `wss://`, bukan `https://`. Lalu upload ulang semua file ke GitHub Pages.

## 5. Cek
Buka MainBareng di laptop, scan dengan HP (coba data seluler), isi nama. Kalau HP masuk ke layar
"Halo, nama!", relay bekerja. Tekan Ctrl+Shift+R di laptop bila halaman lama masih tersimpan.

## Catatan
- Paket gratis: 100.000 permintaan per hari, dan pesan WebSocket masuk dihitung 20 pesan = 1 permintaan.
  Itu cukup untuk banyak sesi bermain bersama teman. Bila terlampaui, relay berhenti sampai pukul 00:00 UTC.
- Kosongkan `RELAY_URL` di `config.js` (isi `''`) untuk kembali ke sambungan langsung PeerJS.
- Bila alamat situs Anda berganti, ubah `ALLOWED_ORIGINS` lalu jalankan `npx wrangler deploy` lagi.
