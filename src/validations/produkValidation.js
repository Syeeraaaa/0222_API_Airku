const h = require('../utils/helper');
const JENIS = ['Galon Isi Ulang', 'Galon Baru', 'Segel/Tutup'];
const STATUS = ['aktif', 'nonaktif'];

// GET /produk?search=&jenis=&status=
exports.list = (query) => {
  const errors = {};
  h.cekPilihan(errors, 'jenis', query.jenis, JENIS, 'Jenis produk tidak valid');
  h.cekPilihan(errors, 'status', query.status, STATUS, 'Status produk tidak valid');
  h.lemparJikaError(errors);
  return { search: h.teks(query.search), jenis: query.jenis, status: query.status };
};

// POST /produk (ubah = false) dan PUT /produk/:id (ubah = true)
exports.simpan = (body, ubah = false) => {
  const errors = {};
  h.cekWajib(errors, 'nama', h.teks(body.nama), 'Nama produk');
  h.cekPilihan(errors, 'jenis', h.teks(body.jenis), JENIS, `Jenis produk harus salah satu dari: ${JENIS.join(', ')}`, 'Jenis produk');
  if (!h.kosong(body.deskripsi) && typeof body.deskripsi !== 'string') errors.deskripsi = 'Deskripsi harus berupa teks';
  h.cekAngka(errors, 'harga', body.harga, 'Harga', 0, 'Harga harus berupa angka bulat dan tidak boleh negatif');
  h.cekAngka(errors, 'stok', body.stok, 'Stok', 0, 'Stok harus berupa angka bulat dan tidak boleh negatif');
  h.cekFoto(errors, 'foto', body.foto);
  if (ubah) h.cekPilihan(errors, 'status', body.status, STATUS, 'Status produk harus aktif atau nonaktif');
  h.lemparJikaError(errors);

  const data = {
    nama: h.teks(body.nama),
    jenis: h.teks(body.jenis),
    harga: Number(body.harga),
    stok: Number(body.stok),
  };
  if (body.deskripsi !== undefined) data.deskripsi = h.teks(body.deskripsi) || null;
  if (body.foto !== undefined) data.foto = body.foto || null;
  if (ubah && body.status) data.status = body.status;
  return data;
};