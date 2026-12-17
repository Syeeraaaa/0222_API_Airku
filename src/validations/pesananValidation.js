const h = require('../utils/helper');
const STATUS = ['Menunggu', 'Diproses', 'Diantar', 'Selesai', 'Dibatalkan'];

// GET /pesanan?search=&status=&tanggal=YYYY-MM-DD
exports.list = (query) => {
  const errors = {};
  h.cekPilihan(errors, 'status', query.status, STATUS, 'Status pesanan tidak valid');
  if (!h.kosong(query.tanggal) && !h.isTanggal(query.tanggal)) errors.tanggal = 'Format tanggal harus YYYY-MM-DD';
  h.lemparJikaError(errors);
  return { search: h.teks(query.search), status: query.status, tanggal: query.tanggal };
};

// POST /pesanan
// Pesanan biasa: { produk_id, jumlah, alamat_id, catatan? }
// Pesan Sekarang dari langganan: { langganan_id, catatan? }
exports.create = (body) => {
  const dariLangganan = body.langganan_id !== undefined && body.langganan_id !== null;
  const errors = {};
  if (dariLangganan) {
    if (!h.isAngkaBulat(body.langganan_id, 1)) errors.langganan_id = 'Langganan tidak valid';
  } else {
    if (!h.isAngkaBulat(body.produk_id, 1)) errors.produk_id = 'Produk wajib dipilih';
    h.cekAngka(errors, 'jumlah', body.jumlah, 'Jumlah', 1, 'Jumlah minimal 1');
    if (!h.isAngkaBulat(body.alamat_id, 1)) errors.alamat_id = 'Alamat wajib dipilih';
  }
  if (!h.kosong(body.catatan) && typeof body.catatan !== 'string') errors.catatan = 'Catatan harus berupa teks';
  h.lemparJikaError(errors);

  const catatan = h.teks(body.catatan) || null;
  if (dariLangganan) return { langganan_id: Number(body.langganan_id), catatan };
  return {
    produk_id: Number(body.produk_id),
    jumlah: Number(body.jumlah),
    alamat_id: Number(body.alamat_id),
    catatan,
  };
};

// PATCH /pesanan/:id/status. foto_bukti opsional.
exports.updateStatus = (body) => {
  const errors = {};
  h.cekPilihan(errors, 'status', body.status, STATUS, 'Status pesanan tidak valid', 'Status');
  h.cekFoto(errors, 'foto_bukti', body.foto_bukti);
  h.lemparJikaError(errors);
  return { status: body.status, foto_bukti: body.foto_bukti || null };
};