const { Op } = require('sequelize');
const { sequelize, Pesanan, Produk, Alamat, Langganan, User } = require('../models');
const { createError } = require('../middleware/error');
const { KOLOM_HITUNGAN } = require('./langgananController');
const validasi = require('../validations/pesananValidation');
const h = require('../utils/helper');

const URUTAN = ['Menunggu', 'Diproses', 'Diantar', 'Selesai']; // urutan admin 

// Data pesanan + nama pelanggan, produk, dan alamat tujuan
const OPSI_DETAIL = {
  attributes: {
    include: [
      [sequelize.col('user.nama'), 'nama_pelanggan'],
      [sequelize.col('user.no_hp'), 'no_hp_pelanggan'],
      [sequelize.col('produk.nama'), 'nama_produk'],
      [sequelize.col('produk.jenis'), 'jenis_produk'],
      [sequelize.col('produk.foto'), 'foto_produk'],
      [sequelize.col('alamat.label'), 'label_alamat'],
      [sequelize.col('alamat.alamat_lengkap'), 'alamat_lengkap'],
      [sequelize.col('alamat.catatan'), 'catatan_alamat'],
    ],
  },
  include: [
    { model: User, as: 'user', attributes: [] },
    { model: Produk, as: 'produk', attributes: [] },
    { model: Alamat, as: 'alamat', attributes: [] },
  ],
};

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

const toResponse = (pesanan) => {
  const p = pesanan.toJSON();
  return { ...p, riwayat_status: riwayatStatus(p.status) };
};

async function detail(id) {
  const pesanan = await Pesanan.findByPk(id, OPSI_DETAIL);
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

// GET /pesanan?search=&status=&tanggal=YYYY-MM-DD 
// Pelanggan hanya melihat pesanannya, admin semua.
exports.getAll = h.handle(async (req, res) => {
  const { search, status, tanggal } = validasi.list(req.query);

  const where = {};
  if (req.user.role === 'pelanggan') where.user_id = req.user.id;
  if (status) where.status = status;
  if (tanggal) where[Op.and] = [sequelize.where(sequelize.fn('DATE', sequelize.col('Pesanan.tanggal_pesan')), tanggal)];
  if (search) {
    where[Op.or] = [{ '$user.nama$': { [Op.like]: `%${search}%` } }, { '$produk.nama$': { [Op.like]: `%${search}%` } }];
  }

  const data = await Pesanan.findAll({
    ...OPSI_DETAIL,
    where,
    order: [
      ['tanggal_pesan', 'DESC'],
      ['id', 'DESC'],
    ],
  });
  h.kirim(res, 200, 'Daftar pesanan berhasil diambil', data.map(toResponse));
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

// POST /pesanan (Pelanggan)
// Pesanan biasa: { produk_id, jumlah, alamat_id, catatan? }
// Pesan Sekarang (REQ-LGN-05): { langganan_id, catatan? }
exports.create = h.handle(async (req, res) => {
  const data = validasi.create(req.body);

  const id = await sequelize.transaction(async (t) => {
    let { produk_id: produkId, jumlah, alamat_id: alamatId } = data;
    let langganan = null;

    if (data.langganan_id) {
      langganan = await Langganan.findByPk(data.langganan_id, {
        attributes: { include: KOLOM_HITUNGAN },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!langganan) throw createError(404, 'Langganan tidak ditemukan');
      if (langganan.user_id !== req.user.id) throw createError(403, 'Anda tidak memiliki akses ke langganan ini');
      if (langganan.status !== 'Aktif') throw createError(400, 'Langganan tidak berstatus Aktif');
      if (!Number(langganan.get('jatuh_tempo'))) throw createError(400, 'Langganan belum jatuh tempo hari ini');
      if (Number(langganan.get('sudah_dipesan_hari_ini'))) {
        throw createError(400, 'Pesanan dari langganan ini sudah dibuat hari ini');
      }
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

    if (langganan) {
      await Langganan.update({ terakhir_dipesan: sequelize.fn('CURDATE') }, { where: { id: langganan.id }, transaction: t });
    }
    return pesanan.id;
  });

  h.kirim(res, 201, 'Pesanan berhasil dibuat', await detail(id));
});

// PATCH /pesanan/:id/status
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

// DELETE /pesanan/:id (Admin)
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