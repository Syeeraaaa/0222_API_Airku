const { createError } = require('../middleware/error');
const { fotoAda } = require('../middleware/upload');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NO_HP_REGEX = /^[0-9]{10,15}$/;
const PASSWORD_MIN = 8;

const handle = (fn) => (req, res, next) => fn(req, res, next).catch(next);

const kirim = (res, status, message, data = null) => res.status(status).json({ success: true, message, data });

const userResponse = (u) => ({
  id: u.id,
  nama: u.nama,
  email: u.email,
  no_hp: u.no_hp,
  role: u.role,
  status: u.status,
  created_at: u.created_at,
});


const teks = (v) => (typeof v === 'string' ? v.trim() : '');
const kosong = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

const isAngkaBulat = (v, min) => {
  if (kosong(v) || typeof v === 'boolean' || typeof v === 'object') return false;
  const s = String(v).trim();
  return /^-?\d+$/.test(s) && Number(s) >= min;
};

const isTanggal = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

const ambilId = (req) => {
  if (!isAngkaBulat(req.params.id, 1)) throw createError(400, 'ID tidak valid');
  return Number(req.params.id);
};


function cekWajib(errors, field, nilai, label) {
  if (kosong(nilai)) errors[field] = `${label} wajib diisi`;
}

function cekEmail(errors, email) {
  if (!email) errors.email = 'Email wajib diisi';
  else if (!EMAIL_REGEX.test(email)) errors.email = 'Format email tidak valid';
}

function cekNoHp(errors, noHp) {
  if (!noHp) errors.no_hp = 'No. HP wajib diisi';
  else if (!NO_HP_REGEX.test(noHp)) errors.no_hp = 'No. HP harus berupa angka 10 sampai 15 digit';
}


function cekPassword(errors, password, wajib = true) {
  if (password === undefined || password === null || password === '') {
    if (wajib) errors.password = 'Password wajib diisi';
    return;
  }
  if (typeof password !== 'string') errors.password = 'Password harus berupa teks';
  else if (password.length < PASSWORD_MIN) errors.password = `Password minimal ${PASSWORD_MIN} karakter`;
}

function cekAngka(errors, field, nilai, label, min, pesanSalah) {
  if (kosong(nilai)) errors[field] = `${label} wajib diisi`;
  else if (!isAngkaBulat(nilai, min)) errors[field] = pesanSalah;
}

function cekPilihan(errors, field, nilai, pilihan, pesanSalah, labelWajib = null) {
  if (kosong(nilai)) {
    if (labelWajib) errors[field] = `${labelWajib} wajib diisi`;
    return;
  }
  if (!pilihan.includes(nilai)) errors[field] = pesanSalah;
}

function cekFoto(errors, field, nilai) {
  if (!kosong(nilai) && !fotoAda(nilai)) errors[field] = 'Foto tidak ditemukan, silakan unggah ulang foto';
}

function lemparJikaError(errors) {
  if (Object.keys(errors).length > 0) throw createError(400, 'Data tidak valid', errors);
}

module.exports = {
  handle,
  kirim,
  userResponse,
  teks,
  kosong,
  isAngkaBulat,
  isTanggal,
  ambilId,
  cekWajib,
  cekEmail,
  cekNoHp,
  cekPassword,
  cekAngka,
  cekPilihan,
  cekFoto,
  lemparJikaError,
};