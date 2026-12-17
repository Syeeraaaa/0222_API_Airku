const h = require('../utils/helper');
const STATUS = ['aktif', 'nonaktif'];

// GET /pelanggan?search=&status=
exports.list = (query) => {
  const errors = {};
  h.cekPilihan(errors, 'status', query.status, STATUS, 'Status akun tidak valid');
  h.lemparJikaError(errors);
  return { search: h.teks(query.search), status: query.status };
};

// POST /pelanggan: nama, email, no HP, password awal (semua wajib)
exports.create = (body) => {
  const data = {
    nama: h.teks(body.nama),
    email: h.teks(body.email).toLowerCase(),
    no_hp: h.teks(body.no_hp),
    password: body.password,
  };
  const errors = {};
  h.cekWajib(errors, 'nama', data.nama, 'Nama');
  h.cekEmail(errors, data.email);
  h.cekNoHp(errors, data.no_hp);
  h.cekPassword(errors, data.password);
  h.lemparJikaError(errors);
  return data;
};

// PUT /pelanggan/:id
exports.update = (body, adminUbahPelanggan) => {
  const data = { nama: h.teks(body.nama), no_hp: h.teks(body.no_hp) };
  const errors = {};
  h.cekWajib(errors, 'nama', data.nama, 'Nama');
  h.cekNoHp(errors, data.no_hp);
  h.cekPassword(errors, body.password, false);
  if (adminUbahPelanggan) {
    if (body.email !== undefined) h.cekEmail(errors, h.teks(body.email).toLowerCase());
    h.cekPilihan(errors, 'status', body.status, STATUS, 'Status akun harus aktif atau nonaktif');
  }
  h.lemparJikaError(errors);

  if (body.password) data.password = body.password;
  if (adminUbahPelanggan && body.email !== undefined) data.email = h.teks(body.email).toLowerCase();
  if (adminUbahPelanggan && body.status) data.status = body.status;
  return data;
};