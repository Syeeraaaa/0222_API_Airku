// Fitur 3.6 Manajemen Pesanan (CRUDS)
// Semua perubahan stok dilakukan dalam satu transaksi (SRS 5.2).
const { Op } = require('sequelize');
const { sequelize, Pesanan, Produk, Alamat, Langganan, User } = require('../models');
const { createError } = require('../middleware/error');
const { hariIni, hitungJatuhTempo } = require('./langgananController');
const validasi = require('../validations/pesananValidation');
const h = require('../utils/helper');

const URUTAN = ['Menunggu', 'Diproses', 'Diantar', 'Selesai']; // urutan admin (REQ-PSN-05)

// Pesanan + data pelanggan, produk, dan alamat tujuan
const INCLUDE_DETAIL = [
  { model: User, as: 'user', attributes: ['id', 'nama', 'no_hp'] },
  { model: Produk, as: 'produk', attributes: ['id', 'nama', 'jenis', 'foto'] },
  { model: Alamat, as: 'alamat', attributes: ['id', 'label', 'alamat_lengkap', 'catatan'] },
];

// Tahapan untuk stepper di halaman detail (REQ-PSN-04), tanpa jam
function riwayatStatus(status) {
  if (status === 'Dibatalkan') {
    return [
      { status: 'Menunggu', selesai: true },
      { status: 'Dibatalkan', selesai: true },
    ];
  }
  const posisi = URUTAN.indexOf(status);
  return URUTAN.map((s, i) => ({ status: s, selesai: i <= posisi }));
}

const toResponse = (pesanan) => ({ ...pesanan.toJSON(), riwayat_status: riwayatStatus(pesanan.status) });

async function detail(id) {
  const pesanan = await Pesanan.findByPk(id, { include: INCLUDE_DETAIL });
  return pesanan ? toResponse(pesanan) : null;
}

// Baris pesanan dikunci selama transaksi
async function kunciPesanan(id, t) {
  const pesanan = await Pesanan.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
  if (!pesanan) throw createError(404, 'Pesanan tidak ditemukan');
  return pesanan;
}

const kembalikanStok = (pesanan, t) =>
  Produk.increment('stok', { by: pesanan.jumlah, where: { id: pesanan.produk_id }, transaction: t });

// GET /pesanan?search=&status=&tanggal=YYYY-MM-DD (REQ-PSN-03, REQ-PSN-09)
// Pelanggan hanya melihat pesanannya, admin semua.
exports.getAll = h.handle(async (req, res) => {
  const { search, status, tanggal } = validasi.list(req.query);

  const where = {};
  if (req.user.role === 'pelanggan') where.user_id = req.user.id;
  if (status) where.status = status;
  if (search) {
    // cari berdasarkan nama pelanggan atau nama produk
    where[Op.or] = [{ '$user.nama$': { [Op.like]: `%${search}%` } }, { '$produk.nama$': { [Op.like]: `%${search}%` } }];
  }

  const rows = await Pesanan.findAll({
    where,
    include: INCLUDE_DETAIL,
    order: [
      ['tanggal_pesan', 'DESC'],
      ['id', 'DESC'],
    ],
  });

  let data = rows.map(toResponse);
  // Filter satu tanggal: tanggal_pesan berbentuk "2026-12-18 08:30:00"
  if (tanggal) data = data.filter((p) => String(p.tanggal_pesan).startsWith(tanggal));
  h.kirim(res, 200, 'Daftar pesanan berhasil diambil', data);
});

// GET /pesanan/:id (pemilik atau admin)
exports.getById = h.handle(async (req, res) => {
  const pesanan = await detail(h.ambilId(req));
  if (!pesanan) throw createError(404, 'Pesanan tidak ditemukan');
  if (req.user.role === 'pelanggan' && pesanan.user_id !== req.user.id) {
    throw createError(403, 'Anda tidak memiliki akses ke pesanan ini');
  }
  h.kirim(res, 200, 'Detail pesanan berhasil diambil', pesanan);
});

// POST /pesanan (Pelanggan) - REQ-PSN-01, REQ-PSN-02
// Pesanan biasa: { produk_id, jumlah, alamat_id, catatan? }
// Pesan Sekarang (REQ-LGN-05): { langganan_id, catatan? }
exports.create = h.handle(async (req, res) => {
  const data = validasi.create(req.body);

  const id = await sequelize.transaction(async (t) => {
    let { produk_id: produkId, jumlah, alamat_id: alamatId } = data;
    let langganan = null;

    if (data.langganan_id) {
      langganan = await Langganan.findByPk(data.langganan_id, { transaction: t, lock: t.LOCK.UPDATE });
      if (!langganan) throw createError(404, 'Langganan tidak ditemukan');
      if (langganan.user_id !== req.user.id) throw createError(403, 'Anda tidak memiliki akses ke langganan ini');
      if (langganan.status !== 'Aktif') throw createError(400, 'Langganan tidak berstatus Aktif');

      const cek = hitungJatuhTempo(langganan);
      if (!cek.jatuh_tempo) throw createError(400, 'Langganan belum jatuh tempo hari ini');
      if (cek.sudah_dipesan_hari_ini) throw createError(400, 'Pesanan dari langganan ini sudah dibuat hari ini');

      produkId = langganan.produk_id;
      jumlah = langganan.jumlah;
      alamatId = langganan.alamat_id;
    }

    // Kunci baris produk supaya dua pesanan bersamaan tidak membuat stok minus
    const produk = await Produk.findByPk(produkId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!produk || produk.status !== 'aktif') throw createError(400, 'Produk tidak tersedia', { produk_id: 'Produk tidak tersedia' });
    if (produk.stok < jumlah) {
      const pesan = `Stok tidak mencukupi (sisa ${produk.stok})`;
      throw createError(400, pesan, { jumlah: pesan });
    }

    const alamat = await Alamat.findByPk(alamatId, { transaction: t });
    if (!alamat || alamat.user_id !== req.user.id) {
      throw createError(400, 'Alamat tidak ditemukan', { alamat_id: 'Alamat tidak ditemukan' });
    }

    // Stok berkurang saat pesanan dibuat; total = harga x jumlah
    await produk.decrement('stok', { by: jumlah, transaction: t });
    const pesanan = await Pesanan.create(
      {
        user_id: req.user.id,
        produk_id: produkId,
        alamat_id: alamatId,
        jumlah,
        total_harga: produk.harga * jumlah,
        catatan: data.catatan,
        status: 'Menunggu',
      },
      { transaction: t },
    );

    // Catat bahwa langganan ini sudah dipesan hari ini
    if (langganan) await langganan.update({ terakhir_dipesan: hariIni() }, { transaction: t });
    return pesanan.id;
  });

  h.kirim(res, 201, 'Pesanan berhasil dibuat', await detail(id));
});

// PATCH /pesanan/:id/status - REQ-PSN-05, REQ-PSN-06, REQ-PSN-07
// Admin: maju satu tahap (Menunggu -> Diproses -> Diantar -> Selesai), foto bukti opsional saat Selesai.
// Pelanggan: hanya { "status": "Dibatalkan" } untuk pesanannya yang masih Menunggu.
exports.updateStatus = h.handle(async (req, res) => {
  const id = h.ambilId(req);
  const { status, foto_bukti: fotoBukti } = validasi.updateStatus(req.body);

  await sequelize.transaction(async (t) => {
    const pesanan = await kunciPesanan(id, t);

    if (req.user.role === 'pelanggan') {
      if (pesanan.user_id !== req.user.id) throw createError(403, 'Anda tidak memiliki akses ke pesanan ini');
      if (status !== 'Dibatalkan') throw createError(403, 'Pelanggan hanya dapat membatalkan pesanan');
      if (pesanan.status !== 'Menunggu') throw createError(400, 'Pesanan hanya dapat dibatalkan saat status Menunggu');
      await pesanan.update({ status: 'Dibatalkan' }, { transaction: t });
      await kembalikanStok(pesanan, t); // stok dikembalikan
      return;
    }

    if (status === 'Dibatalkan') throw createError(403, 'Pembatalan pesanan hanya dapat dilakukan oleh pelanggan');
    if (pesanan.status === 'Selesai' || pesanan.status === 'Dibatalkan') {
      throw createError(400, `Pesanan sudah berstatus ${pesanan.status} dan tidak dapat diubah lagi`);
    }
    const berikutnya = URUTAN[URUTAN.indexOf(pesanan.status) + 1];
    if (status !== berikutnya) {
      throw createError(400, `Status tidak boleh mundur atau dilewati. Status berikutnya adalah ${berikutnya}`, {
        status: `Status berikutnya adalah ${berikutnya}`,
      });
    }
    if (fotoBukti && status !== 'Selesai') {
      const pesan = 'Foto bukti hanya dapat dilampirkan saat status menjadi Selesai';
      throw createError(400, pesan, { foto_bukti: pesan });
    }
    await pesanan.update({ status, foto_bukti: fotoBukti || pesanan.foto_bukti }, { transaction: t });
  });

  const data = await detail(id);
  h.kirim(res, 200, data.status === 'Dibatalkan' ? 'Pesanan berhasil dibatalkan' : 'Status pesanan berhasil diperbarui', data);
});

// DELETE /pesanan/:id (Admin) - REQ-PSN-08: hanya status Menunggu (stok kembali) atau Dibatalkan
exports.remove = h.handle(async (req, res) => {
  const id = h.ambilId(req);
  await sequelize.transaction(async (t) => {
    const pesanan = await kunciPesanan(id, t);
    if (pesanan.status === 'Menunggu') {
      await kembalikanStok(pesanan, t);
    } else if (pesanan.status !== 'Dibatalkan') {
      throw createError(400, 'Pesanan hanya dapat dihapus jika berstatus Menunggu atau Dibatalkan');
    }
    await pesanan.destroy({ transaction: t });
  });
  h.kirim(res, 200, 'Pesanan berhasil dihapus', { id });
});