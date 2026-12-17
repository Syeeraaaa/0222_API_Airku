const h = require('../utils/helper');

const FREKUENSI = ['harian', 'mingguan'];
const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const STATUS = ['Aktif', 'Jeda', 'Berhenti'];
const PESAN_HARI = `Hari harus salah satu dari: ${HARI.join(', ')}`;

// GET /langganan?search=&status=
exports.list = (query) => {
  const errors = {};
  h.cekPilihan(errors, 'status', query.status, STATUS, 'Status langganan tidak valid');
  h.lemparJikaError(errors);
  return { search: h.teks(query.search), status: query.status };
};

// POST /langganan. 
exports.create = (body) => {
  const errors = {};
  if (!h.isAngkaBulat(body.produk_id, 1)) errors.produk_id = 'Produk wajib dipilih';
  h.cekAngka(errors, 'jumlah', body.jumlah, 'Jumlah', 1, 'Jumlah minimal 1');
  if (!h.isAngkaBulat(body.alamat_id, 1)) errors.alamat_id = 'Alamat wajib dipilih';
  h.cekPilihan(errors, 'frekuensi', body.frekuensi, FREKUENSI, 'Frekuensi harus harian atau mingguan', 'Frekuensi');
  if (body.frekuensi === 'mingguan') {
    if (h.kosong(body.hari)) errors.hari = 'Hari wajib dipilih untuk langganan mingguan';
    else if (!HARI.includes(body.hari)) errors.hari = PESAN_HARI;
  }
  if (h.kosong(body.tanggal_mulai)) errors.tanggal_mulai = 'Tanggal mulai wajib diisi';
  else if (!h.isTanggal(body.tanggal_mulai)) errors.tanggal_mulai = 'Format tanggal mulai harus YYYY-MM-DD';
  h.lemparJikaError(errors);

  return {
    produk_id: Number(body.produk_id),
    jumlah: Number(body.jumlah),
    alamat_id: Number(body.alamat_id),
    frekuensi: body.frekuensi,
    hari: body.frekuensi === 'mingguan' ? body.hari : null,
    tanggal_mulai: body.tanggal_mulai,
  };
};

// PUT /langganan/:id. 
exports.update = (body) => {
  const errors = {};
  if (body.jumlah !== undefined && !h.isAngkaBulat(body.jumlah, 1)) errors.jumlah = 'Jumlah minimal 1';
  h.cekPilihan(errors, 'frekuensi', body.frekuensi, FREKUENSI, 'Frekuensi harus harian atau mingguan');
  h.cekPilihan(errors, 'hari', body.hari, HARI, PESAN_HARI);
  if (!h.kosong(body.tanggal_mulai) && !h.isTanggal(body.tanggal_mulai)) {
    errors.tanggal_mulai = 'Format tanggal mulai harus YYYY-MM-DD';
  }
  h.cekPilihan(errors, 'status', body.status, STATUS, 'Status langganan harus Aktif, Jeda, atau Berhenti');
  h.lemparJikaError(errors);

  const data = {};
  if (body.jumlah !== undefined) data.jumlah = Number(body.jumlah);
  if (body.frekuensi) data.frekuensi = body.frekuensi;
  if (body.hari !== undefined) data.hari = body.hari || null;
  if (body.tanggal_mulai) data.tanggal_mulai = body.tanggal_mulai;
  if (body.status) data.status = body.status;
  return data;
};