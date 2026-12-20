const { Op } = require('sequelize');
const { sequelize, Alamat, User, Pesanan, Langganan } = require('../models');
const { createError } = require('../middleware/error');
const validasi = require('../validations/alamatValidation');
const h = require('../utils/helper');

// Alamat harus ada dan milik pelanggan yang login
async function alamatMilik(user, id, transaction) {
  const alamat = await Alamat.findByPk(id, { transaction });
  if (!alamat) throw createError(404, 'Alamat tidak ditemukan');
  if (alamat.user_id !== user.id) throw createError(403, 'Anda tidak memiliki akses ke alamat ini');
  return alamat;
}

// Hanya satu alamat utama per pelanggan 
async function jadikanUtama(userId, id, transaction) {
  await Alamat.update({ is_utama: false }, { where: { user_id: userId }, transaction });
  await Alamat.update({ is_utama: true }, { where: { id }, transaction });
}

// GET /alamat?search=&user_id= 
// Pelanggan: alamatnya sendiri. Admin: semua (bisa disaring per pelanggan).
exports.getAll = h.handle(async (req, res) => {
  const { search, user_id: userId } = validasi.list(req.query);

  const where = {};
  if (req.user.role === 'pelanggan') where.user_id = req.user.id;
  else if (userId) where.user_id = userId;
  if (search) {
    where[Op.or] = [{ label: { [Op.like]: `%${search}%` } }, { alamat_lengkap: { [Op.like]: `%${search}%` } }];
  }

  const data = await Alamat.findAll({
    where,
    include: [{ model: User, as: 'user', attributes: ['id', 'nama'] }], // pemilik alamat
    order: [
      ['is_utama', 'DESC'],
      ['id', 'DESC'],
    ],
  });
  h.kirim(res, 200, 'Daftar alamat berhasil diambil', data);
});

// POST /alamat (Pelanggan) - alamat pertama otomatis jadi alamat utama
exports.create = h.handle(async (req, res) => {
  const { is_utama: isUtama, ...data } = validasi.simpan(req.body);

  const id = await sequelize.transaction(async (t) => {
    const jumlah = await Alamat.count({ where: { user_id: req.user.id }, transaction: t });
    const alamat = await Alamat.create({ catatan: null, ...data, user_id: req.user.id, is_utama: false }, { transaction: t });
    if (jumlah === 0 || isUtama === true) await jadikanUtama(req.user.id, alamat.id, t);
    return alamat.id;
  });
  h.kirim(res, 201, 'Alamat berhasil ditambahkan', await Alamat.findByPk(id));
});

// PUT /alamat/:id (Pemilik) - is_utama: true menjadikannya satu-satunya alamat utama
exports.update = h.handle(async (req, res) => {
  const id = h.ambilId(req);
  const { is_utama: isUtama, ...data } = validasi.simpan(req.body);

  await sequelize.transaction(async (t) => {
    const alamat = await alamatMilik(req.user, id, t);
    await alamat.update(data, { transaction: t });
    if (isUtama === true) await jadikanUtama(req.user.id, id, t);
  });
  h.kirim(res, 200, 'Alamat berhasil diperbarui', await Alamat.findByPk(id));
});

// DELETE /alamat/:id (Pemilik) -ditolak jika dipakai pesanan atau langganan
exports.remove = h.handle(async (req, res) => {
  const id = h.ambilId(req);

  await sequelize.transaction(async (t) => {
    const alamat = await alamatMilik(req.user, id, t);

    if ((await Pesanan.count({ where: { alamat_id: id }, transaction: t })) > 0) {
      throw createError(400, 'Alamat tidak dapat dihapus karena sudah dipakai pada pesanan');
    }
    if ((await Langganan.count({ where: { alamat_id: id }, transaction: t })) > 0) {
      throw createError(400, 'Alamat tidak dapat dihapus karena masih dipakai langganan. Hapus langganannya terlebih dahulu');
    }

    const wasUtama = alamat.is_utama;
    await alamat.destroy({ transaction: t });

    // Kalau yang dihapus alamat utama, alamat terbaru jadi utama
    if (wasUtama) {
      const pengganti = await Alamat.findOne({ where: { user_id: req.user.id }, order: [['id', 'DESC']], transaction: t });
      if (pengganti) await jadikanUtama(req.user.id, pengganti.id, t);
    }
  });
  h.kirim(res, 200, 'Alamat berhasil dihapus', { id });
});