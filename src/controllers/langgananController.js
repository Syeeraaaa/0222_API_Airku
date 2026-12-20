const { Op } = require('sequelize');
const { Langganan, Produk, Alamat, User } = require('../models');
const { createError } = require('../middleware/error');
const validasi = require('../validations/langgananValidation');
const h = require('../utils/helper');

const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

// Tanggal hari ini dalam format YYYY-MM-DD (sesuai jam laptop/server)
function hariIni() {
  const d = new Date();
  const dua = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
}

// Jatuh tempo hari ini (REQ-LGN-05):
// status Aktif, tanggal mulai sudah lewat, dan (harian, atau mingguan dengan hari = hari ini)
// bisa_pesan: jatuh tempo dan belum dipesan hari ini (tombol Pesan Sekarang tampil)
function hitungJatuhTempo(langganan) {
  const tanggal = hariIni();
  const namaHariIni = NAMA_HARI[new Date().getDay()];
  const jatuhTempo =
    langganan.status === 'Aktif' &&
    langganan.tanggal_mulai <= tanggal &&
    (langganan.frekuensi === 'harian' || langganan.hari === namaHariIni);
  const sudahDipesan = langganan.terakhir_dipesan === tanggal;
  return { jatuh_tempo: jatuhTempo, sudah_dipesan_hari_ini: sudahDipesan, bisa_pesan: jatuhTempo && !sudahDipesan };
}

// Langganan + data pelanggan, produk, dan alamatnya
const INCLUDE_DETAIL = [
  { model: User, as: 'user', attributes: ['id', 'nama'] },
  { model: Produk, as: 'produk', attributes: ['id', 'nama', 'harga', 'foto', 'status'] },
  { model: Alamat, as: 'alamat', attributes: ['id', 'label', 'alamat_lengkap'] },
];

const toResponse = (langganan) => ({ ...langganan.toJSON(), ...hitungJatuhTempo(langganan) });

const detail = async (id) => toResponse(await Langganan.findByPk(id, { include: INCLUDE_DETAIL }));

async function langgananMilik(user, id) {
  const langganan = await Langganan.findByPk(id);
  if (!langganan) throw createError(404, 'Langganan tidak ditemukan');
  if (langganan.user_id !== user.id) throw createError(403, 'Anda tidak memiliki akses ke langganan ini');
  return langganan;
}

// Dipakai juga oleh pesananController untuk tombol Pesan Sekarang
exports.hariIni = hariIni;
exports.hitungJatuhTempo = hitungJatuhTempo;

// GET /langganan?search=&status= (REQ-LGN-02, REQ-LGN-06). Jatuh tempo tampil paling atas.
exports.getAll = h.handle(async (req, res) => {
  const { search, status } = validasi.list(req.query);

  const where = {};
  if (req.user.role === 'pelanggan') where.user_id = req.user.id;
  if (search) where['$produk.nama$'] = { [Op.like]: `%${search}%` }; // cari nama produk
  if (status) where.status = status;

  const rows = await Langganan.findAll({ where, include: INCLUDE_DETAIL, order: [['id', 'DESC']] });
  const data = rows.map(toResponse);
  data.sort((a, b) => Number(b.jatuh_tempo) - Number(a.jatuh_tempo)); // yang jatuh tempo di atas
  h.kirim(res, 200, 'Daftar langganan berhasil diambil', data);
});

// POST /langganan (Pelanggan) - REQ-LGN-01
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

// PUT /langganan/:id (Pemilik) - REQ-LGN-03: ubah jumlah, jadwal, status. Field yang tidak dikirim tetap.
exports.update = h.handle(async (req, res) => {
  const id = h.ambilId(req);
  const data = validasi.update(req.body);
  const langganan = await langgananMilik(req.user, id);

  // Gabungkan frekuensi dan hari baru dengan yang lama, lalu cek lagi
  const frekuensi = data.frekuensi || langganan.frekuensi;
  let hari = 'hari' in data ? data.hari : langganan.hari;
  if (frekuensi === 'harian') hari = null;
  if (frekuensi === 'mingguan' && !hari) {
    throw createError(400, 'Hari wajib dipilih untuk langganan mingguan', { hari: 'Hari wajib dipilih untuk langganan mingguan' });
  }

  await langganan.update({ ...data, frekuensi, hari });
  h.kirim(res, 200, 'Langganan berhasil diperbarui', await detail(id));
});

// DELETE /langganan/:id (Pemilik) - REQ-LGN-04: pesanan yang sudah dibuat tidak terpengaruh
exports.remove = h.handle(async (req, res) => {
  const id = h.ambilId(req);
  const langganan = await langgananMilik(req.user, id);
  await langganan.destroy();
  h.kirim(res, 200, 'Langganan berhasil dihapus', { id });
});