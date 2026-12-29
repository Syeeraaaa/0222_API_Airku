## Progress Mingguan

### Minggu 16 (29 Desember 2026)

- **Perbaikan Detail Pelanggan** (`b22e64a`): Memperbaiki `GET /pelanggan/:id` di `pelangganController.js` yang gagal dengan error `attr.includes is not a function` karena sisa `attributes: { include: [...] }` setelah refactor `sequelize.col`. Data produk (`id`, `nama`) dan alamat (`id`, `label`) pada riwayat pesanan kini diambil langsung lewat `include`, sehingga halaman Detail Pelanggan, Ubah Pelanggan, dan Hapus Pelanggan di aplikasi Android berjalan normal.

### Minggu 14 (17 Desember 2026 - 20 Desember 2026)

- **Inisialisasi Repositori & Konfigurasi `.gitignore`** (`99f6ffa`, `111625e`, `02ab01f`): Membuat repositori `0222_API_Airku` dan menambahkan `.gitignore` untuk mengabaikan `node_modules/`, `.env`, `uploads/*`, `.DS_Store`, dan `Thumbs.db`.

- **Skema Database MySQL** (`15e1e00`): Menambahkan `database/schema.sql` berisi 6 tabel (`user`, `alamat`, `produk`, `pesanan`, `langganan`, `refresh_token`) dengan `FOREIGN KEY`, `ENUM` status, `CHECK (jumlah >= 1)`, dan `ON DELETE RESTRICT` agar riwayat pesanan tidak terhapus.

- **Konfigurasi Sequelize & Dependensi** (`2c6aed1`, `3a82aab`, `1960b0d`): Menambahkan `package.json`, `src/config/env.js` untuk membaca `.env` (aturan token 15 menit dan 7 hari), serta `src/config/db.js` untuk koneksi Sequelize ke MySQL. Menambahkan skrip `dev`, `db:init`, dan `seed`.

- **Model Sequelize & Relasi Antar Tabel** (`d885816`, `044e509`, `b4bb55b`, `fb02732`, `37f2af9`, `f622ec5`, `716772a`): Membuat model `Alamat.js`, `Langganan.js`, `Pesanan.js`, `Produk.js`, `RefreshToken.js`, `User.js` dengan `timestamps: false`, serta `models/index.js` yang mendefinisikan relasi `hasMany` / `belongsTo` sesuai ERD.

- **Inisialisasi Database & Seed Admin** (`85480a2`, `cc5cda6`, `60f8d4a`): Menambahkan `database/init.js` untuk menjalankan `schema.sql` (`npm run db:init`) dan `database/seed.js` untuk membuat akun admin dengan password ter-hash `bcrypt` (`npm run seed`), lalu memperbaiki tampilan pesan error koneksi.

- **Middleware Autentikasi, Otorisasi & Error** (`4b4fabc`, `178381e`): Menambahkan `middleware/auth.js` berisi `authenticate` (verifikasi JWT, menolak akun nonaktif → `401`) dan `authorize(...roles)` (cek peran → `403`), serta `middleware/error.js` untuk penanganan error terpusat (`createError`, `notFound`, `errorHandler`).

- **Middleware Upload & Helper Validasi** (`86ecc30`, `4141f28`): Menambahkan `middleware/upload.js` dengan `multer` (hanya JPG/PNG, maksimal 2 MB, cek isi file gambar asli) dan `utils/helper.js` berisi fungsi validasi (`cekEmail`, `cekNoHp`, `cekPassword`, `cekAngka`) serta format respons `{ success, message, data }`.

- **Modul API Autentikasi** (`/auth`) (`5e9f145`, `32ebbbe`, `f6aa5ac`): Mengimplementasikan `authController.js` dan `validations/authValidation.js` untuk register, login, refresh token, dan logout (`POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`). Refresh token disimpan dalam bentuk hash SHA-256 dan dicabut saat logout.

- **Modul API Produk** (`/produk`) (`fd273cb`, `bef2d66`): Mengimplementasikan `produkController.js` dan `produkValidation.js` untuk CRUD dan pencarian produk (`GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`) dengan filter `search`, `jenis`, dan `status`. Pelanggan hanya melihat produk aktif dengan stok > 0, dan produk yang sudah dipakai dinonaktifkan, bukan dihapus.

- **Modul API Upload Foto** (`/upload`) (`ed16bce`): Mengimplementasikan `uploadController.js` untuk unggah foto produk dan foto bukti pengantaran (`POST /upload`, khusus admin) yang mengembalikan `nama_file`.

- **Modul API Alamat** (`/alamat`) (`582e88d`, `c708cee`): Mengimplementasikan `alamatController.js` dan `alamatValidation.js` untuk CRUD dan pencarian alamat (`GET`, `POST`, `PUT /:id`, `DELETE /:id`) dengan aturan satu alamat utama per pelanggan dan penolakan hapus alamat yang masih dipakai pesanan/langganan, menggunakan transaksi `sequelize.transaction`.

- **Modul API Langganan** (`/langganan`) (`f9ccbb3`, `fdea2a8`): Mengimplementasikan `langgananController.js` dan `langgananValidation.js` untuk CRUD dan pencarian langganan (`GET`, `POST`, `PUT /:id`, `DELETE /:id`) dengan frekuensi harian/mingguan, status `Aktif` / `Jeda` / `Berhenti`, serta penanda `jatuh_tempo` dan `bisa_pesan` untuk tombol "Pesan Sekarang".

- **Modul API Pelanggan** (`/pelanggan`) (`aaa5f08`, `275edd0`): Mengimplementasikan `pelangganController.js` dan `pelangganValidation.js` untuk CRUD dan pencarian pelanggan berdasarkan nama/no HP (`GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`). Pelanggan hanya bisa mengubah profilnya sendiri, dan pelanggan yang sudah punya pesanan dinonaktifkan, bukan dihapus.

- **Modul API Pesanan & Status Pengantaran** (`/pesanan`) (`cc5ecbc`, `da5a9f4`): Mengimplementasikan `pesananController.js` dan `pesananValidation.js` (pembuatan pesanan dengan pengurangan stok dalam transaksi atomik + `lock: UPDATE`, alur status `Menunggu → Diproses → Diantar → Selesai` melalui `PATCH /:id/status` yang tidak bisa mundur, pembatalan oleh pelanggan dengan pengembalian stok, foto bukti opsional, pencarian dengan filter status dan tanggal, serta tombol "Pesan Sekarang" dari langganan maksimal sekali sehari).

- **Routing & Entry Point Server** (`bd90cd3`, `56595d8`): Menambahkan `routes/index.js` yang mendaftarkan seluruh endpoint sesuai tabel SRS 4.4 dengan middleware `authenticate` dan `authorize`, serta `src/index.js` sebagai entry point server (Express, CORS, folder statis `/uploads`, endpoint `/health`, dan error handler).

- **Dokumentasi README & Folder Uploads** (`eb2f717`, `691deb0`, `8fa4f79`, `26e7a67`): Menambahkan `README.md` berisi progress mingguan, merevisi rentang tanggal Minggu 14 dan detail skema database, memperbarui progress dengan commit terbaru, serta menambahkan `uploads/.gitkeep` agar folder penyimpanan foto ikut ter-commit tanpa menyertakan file foto.

- **Refactor Relasi Data dengan `include` Sequelize** (`cb29753`): Mengganti `sequelize.col` pada `alamatController.js` dan `pelangganController.js` dengan `include` biasa, sehingga data relasi tampil bersarang (misalnya `user.nama`, `produk.nama`, `alamat.label`).

- **Perhitungan Jatuh Tempo & Filter Tanggal dengan JavaScript** (`1d59108`): Memindahkan perhitungan jatuh tempo langganan ke fungsi `hitungJatuhTempo()` dan `hariIni()` di `langgananController.js`, mengganti `sequelize.literal` dengan logika JavaScript, serta mengubah filter tanggal di `pesananController.js` menjadi filter JavaScript (`startsWith`) tanpa `sequelize.fn`.

- **Penyederhanaan Masa Berlaku Refresh Token** (`386d2f1`): Mengganti `sequelize.fn('NOW')` dan `sequelize.literal('DATE_ADD(...)')` di `authController.js` dengan objek `Date` JavaScript untuk menghitung masa berlaku refresh token 7 hari dan membersihkan token yang sudah kedaluwarsa.

-  **Contoh File Environment** (`85e6213`): Menambahkan `.env.example` berisi daftar variabel yang dibutuhkan (port server, koneksi database, secret JWT, dan data akun admin untuk seed) tanpa nilai rahasia asli, sebagai panduan membuat file `.env`.
