# SIPRAJA | Panduan instalasi Diskominfo Kota Bontang

Paket sumber untuk instalasi baru. Nama paket npm internal masih simkerda-bontang. Aplikasi memakai Next.js 16.5.3, React 19, PostgreSQL dan penyimpanan berkas di disk. Jalankan sebagai layanan Node.js, bukan situs statis.

## 1. Siapkan server

- Minta akses baca ke repositori privat. Cocokkan hasil `git rev-parse HEAD` dengan commit serah terima yang dikonfirmasi pengirim.
- Contoh berikut memakai Linux, Node.js 24 dengan npm 11, PostgreSQL 17, dan reverse proxy HTTPS pada host yang sama. Ganti domain contoh dengan domain yang ditetapkan Diskominfo.
- Sediakan akun sistem khusus aplikasi tanpa hak root, direktori rilis, dan volume persisten kosong di /var/lib/sipraja/uploads yang dapat ditulis akun layanan. Jangan jadikan folder unggahan atau direktori proyek sebagai web root.
- Klon ke direktori baru. Gunakan akun GitHub yang telah diberi akses. Jalankan perintah berikut dari folder yang berisi package.json. Sediakan koneksi ke registry.npmjs.org dan cdn.sheetjs.com saat instalasi.

```sh
git clone https://github.com/aditamailboxxx-ship-it/SIPRAJA.git
cd SIPRAJA
git rev-parse HEAD
node -v
npm -v
npm ci --include=dev
umask 077
cp .env.example .env.local
chmod 600 .env.local
```

Untuk Windows PowerShell gunakan `Copy-Item .env.example .env.local`, batasi akses file dengan ACL dan gunakan jalur absolut Windows untuk STORAGE_DIR. Jangan menimpa konfigurasi server yang sudah ada.

## 2. Konfigurasi khusus server

Edit .env.local secara privat. Pastikan variabel proses yang sudah ada tidak mengarah ke database lain karena skrip mengutamakan nilai dari proses.

| Variabel | Tindakan |
|---|---|
| DATABASE_URL | Isi alamat PostgreSQL baru dengan kredensial dari DBA. Enkode karakter khusus pengguna dan sandi dalam URL. Gunakan koneksi privat dan TLS bila melintasi jaringan. |
| APP_URL | Isi origin HTTPS resmi tanpa garis miring akhir. |
| STORAGE_DIR | Gunakan volume persisten yang sama untuk semua rilis. |
| AUTH_JWT_SECRET, ADMIN_TOTP_KEY | Biarkan kosong pada setup pertama. db:setup mengisi keduanya secara acak. Cadangkan sebagai rahasia dan pertahankan saat pembaruan. |
| COOKIE_SECURE, SESSION_TTL_HOURS | Gunakan true untuk HTTPS dan sesuaikan durasi sesi, bawaan 12 jam. |
| GOOGLE_CLIENT_ID | Jika memakai Google, buat OAuth client tipe Web application, masukkan origin HTTPS resmi pada Authorized JavaScript origins dan isi Client ID. Tidak memerlukan client secret. Tanpa ID, gunakan akun SIPRAJA. |
| NEXT_PUBLIC_DISABLE_CAPTCHA | Untuk akses publik gunakan false dan isi kedua kunci Turnstile untuk domain resmi sebelum build. Login sandi dan pendaftaran produksi ditolak bila konfigurasi tidak lengkap. Pastikan server dapat menghubungi Cloudflare. |

Kunci publik Turnstile masuk ke NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY dan kunci privat masuk ke TURNSTILE_SECRET_KEY. Jangan mengirim .env.local atau kredensial lewat WhatsApp. Perubahan NEXT_PUBLIC_* memerlukan build ulang.

## 3. Inisialisasi PostgreSQL

DBA perlu menyediakan database kosong UTF-8 khusus SIPRAJA. Periksa tujuan DATABASE_URL sebelum menjalankan skrip. Gunakan klaster terisolasi atau minta DBA meninjau role global anon, authenticated dan service_role terlebih dahulu. Untuk klaster baru, jalankan contoh SQL berikut sekali sebagai DBA melalui psql. Abaikan CREATE ROLE yang sudah ada hanya setelah memeriksa atribut role dan keanggotaannya. DBA menyiapkan role dan database kosong terlebih dahulu. Gunakan akun pemilik database khusus SIPRAJA tanpa SUPERUSER atau BYPASSRLS.

```sql
CREATE ROLE anon NOLOGIN NOINHERIT;
CREATE ROLE authenticated NOLOGIN NOINHERIT;
CREATE ROLE service_role NOLOGIN NOINHERIT NOBYPASSRLS;
CREATE ROLE sipraja_app LOGIN NOINHERIT NOSUPERUSER NOBYPASSRLS;
GRANT anon, authenticated TO sipraja_app;
\password sipraja_app
CREATE DATABASE sipraja OWNER sipraja_app ENCODING 'UTF8' TEMPLATE template0;
```

Gunakan sipraja_app dan kata sandi yang baru dibuat di DATABASE_URL. Berikutnya jalankan di shell direktori rilis sebagai pengguna layanan.

```sh
npm run db:setup
```

Skrip menerapkan berkas SQL 00 sampai 05, membuat skema auth, storage dan tabel aplikasi serta direktori unggahan. Pada pemasangan baru, periksa keluaran menunjukkan 0 akun pengguna. Jika ada akun tak terduga, berhenti dan periksa target koneksi. Rilis ini tidak menyediakan perintah reset.

```sh
npm run db:create-admin
```

Masukkan email dinas, nama, dan sandi unik melalui terminal privat. Input sandi dapat terlihat. Email yang sudah ada dapat memperbarui sandi dan hak akun. Buat hanya akun yang ditunjuk.

Gunakan akun layanan khusus pemilik skema SIPRAJA untuk operasi server. Pastikan akun dapat SET ROLE anon dan authenticated. Uji hak akses di staging. Jangan memakai akun superuser sebagai koneksi layanan.

## 4. Build dan publikasi

```sh
npm run build
npm run start -- --hostname 127.0.0.1 --port 3000
```

Atur pengelola layanan server agar menjalankan perintah start dari direktori rilis sebagai akun aplikasi dan otomatis hidup kembali setelah reboot. Jika memakai systemd, tetapkan WorkingDirectory ke direktori proyek dan gunakan jalur absolut npm di ExecStart. Pastikan Node tersedia di PATH layanan.

Gunakan domain HTTPS dengan sertifikat valid. Contoh blok di dalam server Nginx HTTPS yang sudah dikonfigurasi untuk domain tersebut.

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
    client_max_body_size 51m;
    proxy_read_timeout 120s;
}
```

Teruskan juga /api dan /storage ke Node. Jangan cache respons privat di proxy. Hindari pencatatan token URL di log. Sesuaikan batas unggah proxy dengan modul. Batasi port internal Node dan PostgreSQL dari internet.

### Pengamanan login sandi dan Turnstile

- Gunakan tabel `auth.login_limits` dari `db/05_security.sql`. Instalasi yang sudah memakai migrasi 05 dan 06 tidak memerlukan migrasi baru. Jalankan server dev Diskominfo dengan build produksi dan HTTPS.
- Isi `APP_URL` dengan origin HTTPS server yang digunakan, tanpa path. Daftarkan hostname yang sama pada widget Cloudflare. Server memeriksa nilai `hostname` dari Siteverify untuk login sandi dan pendaftaran manual. Setiap perpindahan domain memerlukan penyesuaian APP_URL, hostname Cloudflare, dan kunci bila berubah. Kunci publik harus tersedia saat build. Kunci privat hanya di server.
- Aktifkan `TRUST_PROXY_IP=true` di environment layanan **hanya sesudah** port Node dibatasi ke proxy tepercaya dan proxy terakhir selalu menimpa `X-Forwarded-For` dengan satu IP klien yang benar. Contoh Nginx di atas mengasumsikan Nginx menerima koneksi klien langsung. Jika ada CDN atau penyeimbang beban di depannya, validasi sumber IP pada proxy terlebih dahulu. Jangan meneruskan header mentah dari pengguna. Setelah mengubah konfigurasi, mulai ulang layanan.
- Jika opsi tersebut kosong atau false, aplikasi mengabaikan header IP dan hanya menerapkan batas akun. Jika true, header IP kosong, berantai atau tidak valid akan ditolak dengan HTTP 503. Uji konfigurasi ini sebelum membuka akses. Terapkan juga batas permintaan di proxy.
- Login sandi menerima hingga 8 percobaan per akun dalam jendela 10 menit sejak percobaan pertama setelah CAPTCHA valid. Email, NIP dan username akun yang sama berbagi penghitung. Login sukses mereset penghitung akun bila tidak ada percobaan yang lebih baru. Dengan proxy tepercaya, batas tambahan adalah 30 permintaan per IP per 10 menit untuk masing-masing endpoint login sandi dan pendaftaran manual, termasuk permintaan sukses dan CAPTCHA gagal. Sesuaikan kapasitas proxy untuk kantor dengan IP bersama.
- Saat batas terlampaui, server mengirim HTTP 429 dan `Retry-After` dalam detik. Penolakan tidak memperpanjang waktu tunggu. Login Google menggunakan alur tersendiri.
- Uji simulasi hostname dengan `node tests/turnstile.mjs`. Uji konkurensi `node tests/login-limits.mjs` hanya untuk klaster PostgreSQL sementara kosong di loopback, database `sipraja_limits_test` setelah pemasangan skema 00–06, dengan `SIPRAJA_TEST_PORT` di rentang 49152–65535 dan kredensial pengujian sementara PostgreSQL. Skrip mengisi data sintetis. Jangan menjalankannya di klaster operasional.

## 5. Uji penerimaan sebelum dibuka untuk umum

- [ ] Halaman utama, /register, /login dan /portal tampil melalui HTTPS. Login dan logout berfungsi.
- [ ] Akun baru dan akun tanpa izin tidak dapat membuka data atau fitur admin. Uji pengaturan peran dan Authenticator dengan waktu server tersinkronisasi.
- [ ] Jika diaktifkan, uji Google dari domain resmi dan pastikan CAPTCHA yang gagal ditolak.
- [ ] Di staging, unggah PDF uji, pratinjau sebagai admin, minta revisi dan unggah pengganti. Cek berkas tetap tersedia setelah layanan dimulai ulang.
- [ ] Periksa data awal LPPD dan pengajuan, lalu uji pembatasan akses antarinstansi. Jangan menyalin database staging ke produksi.
- [ ] Selesaikan tinjauan keamanan dan uji pemulihan sebelum membuka akses publik.

## 6. Operasi dan pemulihan

Cadangkan PostgreSQL, role dan izin terkait, seluruh STORAGE_DIR serta rahasia server secara terkoordinasi. Simpan cadangan terenkripsi terpisah dari rilis. Uji pemulihan di lingkungan terisolasi. Saat memperbarui, gunakan direktori rilis baru dan tinjau migrasi dahulu. Simpan rilis lama beserta cadangan yang sesuai untuk pemulihan.

Jika login gagal, cek HTTPS, cookie, waktu server dan konfigurasi koneksi. Untuk kegagalan unggah cek izin volume dan batas proxy. Jika pratinjau gagal, periksa APP_URL, jalur /storage dan izin akses. Jangan membagikan log yang mengandung token atau data pemohon.

## Isi paket

Paket berisi kode, konfigurasi contoh, dependensi terkunci, skrip, SQL skema, aset publik serta templat resmi. PDF contoh bawaan aplikasi di public/sample-document.pdf hanya berisi label sampel. Paket tidak menyertakan dump data lokal, direktori unggahan, akun pengguna, sesi browser, .env.local, log, node_modules, atau build .next.


## 6. Pemeriksaan khusus rilis GitHub

- Sediakan klaster PostgreSQL khusus. Untuk instalasi baru, DBA dapat membuat role global NOLOGIN anon, authenticated dan service_role terlebih dahulu sesuai db/00_compat.sql. Gunakan pemilik skema khusus tanpa SUPERUSER untuk setup dan operasi yang memerlukan kepemilikan tabel. Pastikan akun layanan dapat SET ROLE ke anon dan authenticated. Jangan beri keanggotaan service_role ke akun layanan. Tinjau keanggotaan kembali setelah setiap setup dan cabut service_role dari akun aplikasi sebelum menjalankan layanan. Role service_role tidak dipakai untuk permintaan pengguna.
- Pastikan 05_security.sql telah terpasang. Uji terpisah hanya di database uji kosong dengan psql -X -v ON_ERROR_STOP=1 -f tests/access.sql setelah setup. Skrip uji memakai transaksi yang diakhiri ROLLBACK. Jangan jalankan pengujian di produksi.
- Pastikan admin memeriksa nama instansi pengguna sebelum menaikkan peran. Hak unit mengikuti kecocokan nama instansi yang tersimpan dengan nama OPD pengampu, tanpa membedakan kapital. Perubahan nama instansi staf harus melalui administrator database. Uji lintas OPD termasuk data dukung LPPD dan alur TKKSD bersama pemilik proses.
- Batasi akses Node ke proxy tepercaya. Timpa X-Forwarded-For dengan IP asli pengunjung. Tambahkan pembatasan laju untuk login, registrasi, Google, API dan unggahan di proxy. Aplikasi membatasi delapan percobaan login sandi per pasangan IP dan identitas dalam sepuluh menit. Keberhasilan login menghapus penghitung.
- Gunakan HTTPS sejak awal. Uji sesi login, verifikasi Authenticator, penolakan akses dari akun berbeda dan logout. Periksa juga pemulihan progres TKKSD setelah masuk kembali. URL dokumen privat memerlukan sesi aktif dan izin saat dibuka. Batas aplikasi maksimal 50 MiB dan dapat lebih rendah per modul. Tambahkan pemindaian malware dan karantina sebelum dokumen tersedia. Pemeriksaan format awal di aplikasi belum memindai isi dokumen untuk malware.
- Jalankan npm audit --omit=dev dan tinjau hasilnya sebelum publikasi. Verifikasi kembali dokumen cetak, khususnya nama dan NIP penandatangan yang sekarang dikosongkan. Lengkapi secara resmi sebelum dokumen diterbitkan.
- Untuk pembaruan, simpan konfigurasi dan unggahan di luar Git. Uji migrasi terhadap salinan staging dan verifikasi pemulihan sebelum pergantian versi. Kembali ke commit dan cadangan yang cocok bila uji gagal.


## Pembaruan periode LPPD dan IKK

1. Untuk server yang sudah berisi data, cadangkan PostgreSQL, direktori unggahan dan konfigurasi rahasia. Uji pemulihan dan migrasi pada salinan terisolasi. Hentikan penulisan selama pembaruan. Gunakan konfigurasi server yang sudah ada.
2. Jalankan `npm ci`, `npm run db:setup` lalu `npm run build` dan mulai ulang layanan. Setup memasang `db/06_periods.sql` setelah `05_security.sql`. Jangan membuat ulang akun admin untuk pembaruan.
3. Migrasi mengambil tahun dari `details.tahun`, lalu dari awalan ID IKK. Jika keduanya tidak tersedia, asumsi historisnya 2026. Periksa baris tersebut sebelum migrasi. Periksa juga identitas OPD, kode IKK dan triwulan. Baris yang memiliki kombinasi tahun, triwulan, kode dan ID OPD yang sama akan menggagalkan pembuatan indeks unik. Tinjau bersama pemilik data dan perbaiki sumbernya lalu ulangi setup. Jangan menghapus baris otomatis. Kolom lama tetap disimpan.
4. Pada database uji kosong yang sudah disiapkan, jalankan `psql -X -v ON_ERROR_STOP=1 -f tests/access.sql` dan `psql -X -v ON_ERROR_STOP=1 -f tests/periods.sql` dengan koneksi khusus pengujian. Kedua skrip memakai ROLLBACK. Jangan menjalankan skrip pengujian pada produksi.

### Pergantian tahun dan penggunaan

- Buka ulang halaman setelah 1 Januari pukul 00.00 WITA. Pilihan tahun bertambah otomatis. Grafik makro menampilkan lima tahun terakhir dan menyimpan nilai sebelumnya.
- Pada menu IKK, Super Admin memilih satu tahun tujuan dan menekan **Salin Struktur IKK**. Struktur disalin dari tahun sebelumnya untuk triwulan yang tersedia. Baris tujuan yang sudah ada dilewati. Capaian, berkas, catatan dan persetujuan tidak ikut disalin. Jika struktur berubah, periksa kembali kode dan OPD sebelum pengisian.
- Setelah verifikasi, pilih **Kunci Tahun**. IKK, nilai makro dan dokumen pada tahun itu menjadi hanya baca. Super Admin perlu memilih **Buka Kunci** sebelum koreksi. Penyalinan dan perubahan kunci tercatat dalam log audit.
- Impor Excel per OPD dan urusan. Pilih tahun tujuan sebelum membuka berkas. Kolom Tahun yang diisi harus sesuai. Jika kolom Triwulan diisi, lengkapi setiap baris. Jika seluruhnya kosong, data berlaku untuk empat triwulan. Impor memperbarui kombinasi yang cocok. Ekspor hasil filter sebagai cadangan sebelum impor.
- Jika penyimpanan gagal, pertahankan formulir terbuka dan coba simpan lagi setelah koneksi pulih. Cache dokumen browser masih berbasis tahun dan dapat terbaca antarlogin pada profil browser yang sama. Gunakan profil browser terpisah untuk akun berbeda.

### Uji Turnstile di localhost

Untuk pengembangan dengan internet, salin `.env.development.example` menjadi `.env.development.local` di root proyek dan jalankan ulang `npm run dev`. Pengaturan ini lebih diutamakan daripada `.env.local` saat pengembangan. Biarkan file tersebut di komputer pengembang. Hapus pengaturan uji sebelum mencoba kunci asli di mode pengembangan.

Kunci uji publik Cloudflare selalu meloloskan verifikasi dan tidak melindungi dari bot. Periksa widget pada login manual dan langkah Keamanan Akun saat mendaftar. Jalankan `node tests/turnstile.mjs` untuk memeriksa simulasi verifikasi sukses, gagal, dan penolakan konfigurasi uji di produksi.

Produksi memerlukan kunci asli untuk hostname server, konfigurasi publik sebelum build, dan secret di server. Jangan memasang kunci uji di server. Lihat [panduan pengujian Cloudflare](https://developers.cloudflare.com/turnstile/troubleshooting/testing/).
