const h = require('../utils/helper');

// GET /alamat?search=&user_id=  (user_id hanya dipakai admin)
exports.list = (query) => {
  const errors = {};
  if (query.user_id !== undefined && !h.isAngkaBulat(query.user_id, 1)) errors.user_id = 'user_id tidak valid';
  h.lemparJikaError(errors);
  return {
    search: h.teks(query.search),
    user_id: query.user_id === undefined ? undefined : Number(query.user_id),
  };
};

// POST /alamat dan PUT /alamat/:id
// is_utama: true / false / undefined (tidak dikirim)
exports.simpan = (body) => {
  const errors = {};
  h.cekWajib(errors, 'label', h.teks(body.label), 'Label');
  h.cekWajib(errors, 'alamat_lengkap', h.teks(body.alamat_lengkap), 'Alamat lengkap');
  if (!h.kosong(body.catatan) && typeof body.catatan !== 'string') errors.catatan = 'Catatan patokan harus berupa teks';

  let isUtama;
  if (body.is_utama !== undefined) {
    if ([true, 'true', 1, '1'].includes(body.is_utama)) isUtama = true;
    else if ([false, 'false', 0, '0'].includes(body.is_utama)) isUtama = false;
    else errors.is_utama = 'is_utama harus true atau false';
  }
  h.lemparJikaError(errors);

  const data = { label: h.teks(body.label), alamat_lengkap: h.teks(body.alamat_lengkap), is_utama: isUtama };
  if (body.catatan !== undefined) data.catatan = h.teks(body.catatan) || null;
  return data;
};