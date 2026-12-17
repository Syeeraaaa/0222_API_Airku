
CREATE DATABASE IF NOT EXISTS airku
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE airku;


DROP TABLE IF EXISTS refresh_token;
DROP TABLE IF EXISTS langganan;
DROP TABLE IF EXISTS pesanan;
DROP TABLE IF EXISTS alamat;
DROP TABLE IF EXISTS produk;
DROP TABLE IF EXISTS `user`;

-- ---------------------------------------------------------------------
-- user: admin dan pelanggan (REQ-AUT-01, REQ-OTO-01)
-- ---------------------------------------------------------------------
CREATE TABLE `user` (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama          VARCHAR(100) NOT NULL,
  email         VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  no_hp         VARCHAR(15)  NOT NULL,
  role          ENUM('admin', 'pelanggan') NOT NULL DEFAULT 'pelanggan',
  status        ENUM('aktif', 'nonaktif')  NOT NULL DEFAULT 'aktif',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_email (email)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- alamat: alamat pengantaran milik pelanggan (REQ-ALM-01..05)
-- ---------------------------------------------------------------------
CREATE TABLE alamat (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id        INT UNSIGNED NOT NULL,
  label          VARCHAR(50)  NOT NULL,
  alamat_lengkap VARCHAR(255) NOT NULL,
  catatan        VARCHAR(255) NULL,
  is_utama       TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  CONSTRAINT fk_alamat_user FOREIGN KEY (user_id)
    REFERENCES `user` (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- produk: galon dan perlengkapannya (REQ-PRD-01..06)
-- harga dan stok UNSIGNED: database ikut menolak nilai negatif
-- ---------------------------------------------------------------------
CREATE TABLE produk (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama      VARCHAR(100) NOT NULL,
  jenis     ENUM('Galon Isi Ulang', 'Galon Baru', 'Segel/Tutup') NOT NULL,
  deskripsi TEXT         NULL,
  harga     INT UNSIGNED NOT NULL,
  stok      INT UNSIGNED NOT NULL DEFAULT 0,
  foto      VARCHAR(255) NULL,
  status    ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif',
  PRIMARY KEY (id)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- pesanan: satu pesanan = satu produk ke satu alamat (REQ-PSN-01..09)
-- tidak bisa terhapus permanen, sehingga riwayat tetap aman
-- ---------------------------------------------------------------------
CREATE TABLE pesanan (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       INT UNSIGNED NOT NULL,
  produk_id     INT UNSIGNED NOT NULL,
  alamat_id     INT UNSIGNED NOT NULL,
  jumlah        INT UNSIGNED NOT NULL,
  total_harga   INT UNSIGNED NOT NULL,
  catatan       VARCHAR(255) NULL,
  status        ENUM('Menunggu', 'Diproses', 'Diantar', 'Selesai', 'Dibatalkan')
                NOT NULL DEFAULT 'Menunggu',
  foto_bukti    VARCHAR(255) NULL,
  tanggal_pesan DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT chk_pesanan_jumlah CHECK (jumlah >= 1),
  CONSTRAINT fk_pesanan_user FOREIGN KEY (user_id)
    REFERENCES `user` (id) ON DELETE RESTRICT,
  CONSTRAINT fk_pesanan_produk FOREIGN KEY (produk_id)
    REFERENCES produk (id) ON DELETE RESTRICT,
  CONSTRAINT fk_pesanan_alamat FOREIGN KEY (alamat_id)
    REFERENCES alamat (id) ON DELETE RESTRICT
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- langganan: jadwal pesanan rutin, sifatnya pengingat (REQ-LGN-01..06)
-- hari: wajib untuk mingguan, NULL untuk harian
-- terakhir_dipesan: kolom internal, tanggal terakhir
--   tombol "Pesan Sekarang" dipakai, supaya tidak bisa dua kali sehari
-- ---------------------------------------------------------------------
CREATE TABLE langganan (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       INT UNSIGNED NOT NULL,
  produk_id     INT UNSIGNED NOT NULL,
  alamat_id     INT UNSIGNED NOT NULL,
  jumlah        INT UNSIGNED NOT NULL,
  frekuensi     ENUM('harian', 'mingguan') NOT NULL,
  hari          ENUM('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu') NULL,
  tanggal_mulai DATE NOT NULL,
  status        ENUM('Aktif', 'Jeda', 'Berhenti') NOT NULL DEFAULT 'Aktif',
  terakhir_dipesan DATE NULL,
  PRIMARY KEY (id),
  CONSTRAINT chk_langganan_jumlah CHECK (jumlah >= 1),
  CONSTRAINT fk_langganan_user FOREIGN KEY (user_id)
    REFERENCES `user` (id) ON DELETE CASCADE,
  CONSTRAINT fk_langganan_produk FOREIGN KEY (produk_id)
    REFERENCES produk (id) ON DELETE RESTRICT,
  CONSTRAINT fk_langganan_alamat FOREIGN KEY (alamat_id)
    REFERENCES alamat (id) ON DELETE RESTRICT
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- refresh_token: refresh token yang masih aktif
-- Kolom token menyimpan HASH SHA-256 dari token, bukan token aslinya,
-- supaya kalau database bocor token tidak bisa langsung dipakai.
-- ---------------------------------------------------------------------
CREATE TABLE refresh_token (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  token      CHAR(64)     NOT NULL,
  expires_at DATETIME     NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_refresh_token (token),
  CONSTRAINT fk_refresh_user FOREIGN KEY (user_id)
    REFERENCES `user` (id) ON DELETE CASCADE
) ENGINE = InnoDB;