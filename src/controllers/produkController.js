const { Op } = require('sequelize');
const { Produk, Pesanan, Langganan } = require('../models');
const { createError } = require('../middleware/error');
const validasi = require('../validations/produkValidation');
const h = require('../utils/helper');

// GET /produk?search=&jenis=&status= 
// Pelanggan hanya melihat produk aktif dengan stok > 0.
exports.getAll = h.handle(async (req, res) => {
  const { search, jenis, status } = validasi.list(req.query);

  const where = {};
  if (search) where.nama = { [Op.like]: `%${search}%` };
  if (jenis) where.jenis = jenis;
  if (req.user.role === 'pelanggan') {
    where.status = 'aktif';
    where.stok = { [Op.gt]: 0 };
  } else if (status) {
    where.status = status;
  }

  const data = await Produk.findAll({ where, order: [['id', 'DESC']] });
  h.kirim(res, 200, 'Daftar produk berhasil diambil', data);
});

// GET /produk/:id
exports.getById = h.handle(async (req, res) => {
  const produk = await Produk.findByPk(h.ambilId(req));
  const tersembunyi = req.user.role === 'pelanggan' && produk && (produk.status !== 'aktif' || produk.stok <= 0);
  if (!produk || tersembunyi) throw createError(404, 'Produk tidak ditemukan');
  h.kirim(res, 200, 'Detail produk berhasil diambil', produk);
});

// POST /produk (Admin)
exports.create = h.handle(async (req, res) => {
  const data = validasi.simpan(req.body);
  const produk = await Produk.create({ deskripsi: null, foto: null, ...data, status: 'aktif' });
  h.kirim(res, 201, 'Produk berhasil ditambahkan', produk);
});

// PUT /produk/:id (Admin) 
exports.update = h.handle(async (req, res) => {
  const produk = await Produk.findByPk(h.ambilId(req));
  if (!produk) throw createError(404, 'Produk tidak ditemukan');

  const data = validasi.simpan(req.body, true);
  await produk.update(data);
  h.kirim(res, 200, 'Produk berhasil diperbarui', produk);
});

// DELETE /produk/:id (Admin)
exports.remove = h.handle(async (req, res) => {
  const id = h.ambilId(req);
  const produk = await Produk.findByPk(id);
  if (!produk) throw createError(404, 'Produk tidak ditemukan');

  const dipakai = (await Pesanan.count({ where: { produk_id: id } })) + (await Langganan.count({ where: { produk_id: id } }));
  if (dipakai > 0) {
    await produk.update({ status: 'nonaktif' });
    return h.kirim(res, 200, 'Produk sudah dipakai pesanan atau langganan, sehingga dinonaktifkan', {
      id,
      dihapus: false,
      status: 'nonaktif',
    });
  }

  await produk.destroy();
  return h.kirim(res, 200, 'Produk berhasil dihapus', { id, dihapus: true });
});