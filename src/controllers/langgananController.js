const { Op } = require('sequelize');
const { sequelize, Langganan, Produk, Alamat, User } = require('../models');
const { createError } = require('../middleware/error');
const validasi = require('../validations/langgananValidation');
const h = require('../utils/helper');

const JATUH_TEMPO = `(\`Langganan\`.status = 'Aktif' AND \`Langganan\`.tanggal_mulai <= CURDATE()
  AND (\`Langganan\`.frekuensi = 'harian' OR \`Langganan\`.hari = ELT(DAYOFWEEK(CURDATE()),
  'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu')))`;
const SUDAH_DIPESAN = 'COALESCE(`Langganan`.terakhir_dipesan = CURDATE(), 0)';

const KOLOM_HITUNGAN = [
  [sequelize.literal(JATUH_TEMPO), 'jatuh_tempo'],
  [sequelize.literal(SUDAH_DIPESAN), 'sudah_dipesan_hari_ini'],
];

const OPSI_DETAIL = {
  attributes: {
    include: [
      ...KOLOM_HITUNGAN,
      [sequelize.col('user.nama'), 'nama_pelanggan'],
      [sequelize.col('produk.nama'), 'nama_produk'],
      [sequelize.col('produk.harga'), 'harga_produk'],
      [sequelize.col('produk.foto'), 'foto_produk'],
      [sequelize.col('produk.status'), 'status_produk'],
      [sequelize.col('alamat.label'), 'label_alamat'],
      [sequelize.col('alamat.alamat_lengkap'), 'alamat_lengkap'],
    ],
  },
  include: [
    { model: User, as: 'user', attributes: [] },
    { model: Produk, as: 'produk', attributes: [] },
    { model: Alamat, as: 'alamat', attributes: [] },
  ],
};

function toResponse(langganan) {
  const l = langganan.toJSON();
  const jatuhTempo = Boolean(Number(l.jatuh_tempo));
  const sudahDipesan = Boolean(Number(l.sudah_dipesan_hari_ini));
  return { ...l, jatuh_tempo: jatuhTempo, sudah_dipesan_hari_ini: sudahDipesan, bisa_pesan: jatuhTempo && !sudahDipesan };
}

const detail = async (id) => toResponse(await Langganan.findByPk(id, OPSI_DETAIL));

async function langgananMilik(user, id) {
  const langganan = await Langganan.findByPk(id);
  if (!langganan) throw createError(404, 'Langganan tidak ditemukan');
  if (langganan.user_id !== user.id) throw createError(403, 'Anda tidak memiliki akses ke langganan ini');
  return langganan;
}

exports.KOLOM_HITUNGAN = KOLOM_HITUNGAN;

// GET /langganan?search=&status= 
exports.getAll = h.handle(async (req, res) => {
  const { search, status } = validasi.list(req.query);

  const where = {};
  if (req.user.role === 'pelanggan') where.user_id = req.user.id;
  if (search) where['$produk.nama$'] = { [Op.like]: `%${search}%` };
  if (status) where.status = status;

  const data = await Langganan.findAll({
    ...OPSI_DETAIL,
    where,
    order: [
      [sequelize.literal('jatuh_tempo'), 'DESC'],
      ['id', 'DESC'],
    ],
  });
  h.kirim(res, 200, 'Daftar langganan berhasil diambil', data.map(toResponse));
});

// POST /langganan (Pelanggan) 
exports.create = h.handle(async (req, res) => {
  const data = validasi.create(req.body);

  const produk = await Produk.findByPk(data.produk_id);
  if (!produk || produk.status !== 'aktif') throw createError(400, 'Produk tidak tersedia', { produk_id: 'Produk tidak tersedia' });
  const alamat = await Alamat.findByPk(data.alamat_id);
  if (!alamat || alamat.user_id !== req.user.id) {
    throw createError(400, 'Alamat tidak ditemukan', { alamat_id: 'Alamat tidak ditemukan' });
  }

  const langganan = await Langganan.create({ ...data, user_id: req.user.id, status: 'Aktif' });
  h.kirim(res, 201, 'Langganan berhasil dibuat', await detail(langganan.id));
});

// PUT /langganan/:id (Pemilik) 
exports.update = h.handle(async (req, res) => {
  const id = h.ambilId(req);
  const data = validasi.update(req.body);
  const langganan = await langgananMilik(req.user, id);

  const frekuensi = data.frekuensi || langganan.frekuensi;
  let hari = 'hari' in data ? data.hari : langganan.hari;
  if (frekuensi === 'harian') hari = null;
  if (frekuensi === 'mingguan' && !hari) {
    throw createError(400, 'Hari wajib dipilih untuk langganan mingguan', { hari: 'Hari wajib dipilih untuk langganan mingguan' });
  }

  await langganan.update({ ...data, frekuensi, hari });
  h.kirim(res, 200, 'Langganan berhasil diperbarui', await detail(id));
});

// DELETE /langganan/:id (Pemilik)
exports.remove = h.handle(async (req, res) => {
  const id = h.ambilId(req);
  const langganan = await langgananMilik(req.user, id);
  await langganan.destroy();
  h.kirim(res, 200, 'Langganan berhasil dihapus', { id });
});