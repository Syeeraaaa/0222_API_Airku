const h = require('../utils/helper');
const { createError } = require('../middleware/error');

// POST /auth/register
exports.register = (body) => {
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

// POST /auth/login
exports.login = (body) => {
  const data = { email: h.teks(body.email).toLowerCase(), password: body.password };
  const errors = {};
  h.cekWajib(errors, 'email', data.email, 'Email');
  if (typeof data.password !== 'string' || data.password === '') errors.password = 'Password wajib diisi';
  h.lemparJikaError(errors);
  return data;
};

// POST /auth/refresh dan POST /auth/logout
exports.refreshToken = (body) => {
  const token = h.teks(body.refresh_token);
  if (!token) throw createError(400, 'Data tidak valid', { refresh_token: 'Refresh token wajib diisi' });
  return token;
};