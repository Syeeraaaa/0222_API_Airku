const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { sequelize, User, Alamat, Pesanan, Langganan, RefreshToken, Produk } = require('../models');
const { createError } = require('../middleware/error');
const validasi = require('../validations/pelangganValidation');
const h = require('../utils/helper');

async function cariPelanggan(id) {
  const user = await User.findByPk(id);
  if (!user || user.role !== 'pelanggan') throw createError(404, 'Pelanggan tidak ditemukan');
  return user;
}

async function emailDipakai(email, kecualiId = 0) {
  return Boolean(await User.findOne({ where: { email, id: { [Op.ne]: kecualiId } } }));
}

// GET /pelanggan?search=&status= (Admin) 
exports.getAll = h.handle(async (req, res) => {
  const { search, status } = validasi.list(req.query);

  const where = { role: 'pelanggan' };
  if (search) where[Op.or] = [{ nama: { [Op.like]: `%${search}%` } }, { no_hp: { [Op.like]: `%${search}%` } }];
  if (status) where.status = status;

  const data = await User.findAll({ where, order: [['nama', 'ASC']] });
  h.kirim(res, 200, 'Daftar pelanggan berhasil diambil', data.map(h.userResponse));
});

// GET /pelanggan/:id (Admin) 
exports.getById = h.handle(async (req, res) => {
  const id = h.ambilId(req);
  const user = await cariPelanggan(id);
  const alamat = await Alamat.findAll({
    where: { user_id: id },
    order: [
      ['is_utama', 'DESC'],
      ['id', 'DESC'],
    ],
  });
  const pesanan = await Pesanan.findAll({
    where: { user_id: id },
    attributes: {
      include: [
      { model: Produk, as: 'produk', attributes: ['id', 'nama'] },
      { model: Alamat, as: 'alamat', attributes: ['id', 'label'] },
      ],
    },
    include: [
      { model: Produk, as: 'produk', attributes: [] },
      { model: Alamat, as: 'alamat', attributes: [] },
    ],
    order: [
      ['tanggal_pesan', 'DESC'],
      ['id', 'DESC'],
    ],
  });
  h.kirim(res, 200, 'Detail pelanggan berhasil diambil', { ...h.userResponse(user), alamat, pesanan });
});

// POST /pelanggan (Admin) 
exports.create = h.handle(async (req, res) => {
  const data = validasi.create(req.body);
  if (await emailDipakai(data.email)) throw createError(400, 'Email sudah terdaftar', { email: 'Email sudah terdaftar' });

  const user = await User.create({
    nama: data.nama,
    email: data.email,
    password_hash: await bcrypt.hash(data.password, 10),
    no_hp: data.no_hp,
    role: 'pelanggan',
    status: 'aktif',
  });
  await user.reload();
  h.kirim(res, 201, 'Pelanggan berhasil ditambahkan', h.userResponse(user));
});

// PUT /pelanggan/:id 
exports.update = h.handle(async (req, res) => {
  const id = h.ambilId(req);
  const isSendiri = req.user.id === id;
  const adminUbahPelanggan = req.user.role === 'admin' && !isSendiri;

  if (req.user.role === 'pelanggan' && !isSendiri) {
    throw createError(403, 'Anda tidak memiliki akses ke data pelanggan lain');
  }
  const target = await User.findByPk(id);
  if (!target || (!isSendiri && target.role !== 'pelanggan')) throw createError(404, 'Pelanggan tidak ditemukan');

  const data = validasi.update(req.body, adminUbahPelanggan);
  const ubah = { nama: data.nama, no_hp: data.no_hp };
  if (data.password) ubah.password_hash = await bcrypt.hash(data.password, 10);
  if (data.email && data.email !== target.email) {
    if (await emailDipakai(data.email, id)) throw createError(400, 'Email sudah terdaftar', { email: 'Email sudah terdaftar' });
    ubah.email = data.email;
  }
  if (data.status) ubah.status = data.status;

  await sequelize.transaction(async (t) => {
    await target.update(ubah, { transaction: t });
    if (ubah.status === 'nonaktif') await RefreshToken.destroy({ where: { user_id: id }, transaction: t });
  });
  h.kirim(res, 200, 'Data berhasil diperbarui', h.userResponse(target));
});

// DELETE /pelanggan/:id (Admin)
exports.remove = h.handle(async (req, res) => {
  const id = h.ambilId(req);
  const user = await cariPelanggan(id);

  if ((await Pesanan.count({ where: { user_id: id } })) > 0) {
    await sequelize.transaction(async (t) => {
      await user.update({ status: 'nonaktif' }, { transaction: t });
      await RefreshToken.destroy({ where: { user_id: id }, transaction: t });
    });
    return h.kirim(res, 200, 'Pelanggan sudah memiliki pesanan, sehingga akunnya dinonaktifkan', {
      id,
      dihapus: false,
      status: 'nonaktif',
    });
  }


  await sequelize.transaction(async (t) => {
    await Langganan.destroy({ where: { user_id: id }, transaction: t });
    await Alamat.destroy({ where: { user_id: id }, transaction: t });
    await RefreshToken.destroy({ where: { user_id: id }, transaction: t });
    await user.destroy({ transaction: t });
  });
  return h.kirim(res, 200, 'Pelanggan berhasil dihapus', { id, dihapus: true });
});