const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const config = require('../config/env');
const { User, RefreshToken } = require('../models');
const { createError } = require('../middleware/error');
const validasi = require('../validations/authValidation');
const h = require('../utils/helper');


const buatAccessToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, config.jwt.accessSecret, { expiresIn: config.jwt.accessExpiresIn });


const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// POST /auth/register 
exports.register = h.handle(async (req, res) => {
  const data = validasi.register(req.body);

  if (await User.findOne({ where: { email: data.email } })) {
    throw createError(400, 'Email sudah terdaftar', { email: 'Email sudah terdaftar' });
  }

  const user = await User.create({
    nama: data.nama,
    email: data.email,
    password_hash: await bcrypt.hash(data.password, 10),
    no_hp: data.no_hp,
    role: 'pelanggan',
    status: 'aktif',
  });
  await user.reload(); 
  h.kirim(res, 201, 'Registrasi berhasil, silakan login', h.userResponse(user));
});

// POST /auth/login 
exports.login = h.handle(async (req, res) => {
  const { email, password } = validasi.login(req.body);
  const user = await User.findOne({ where: { email } });

  const cocok = user && user.status === 'aktif' && (await bcrypt.compare(password, user.password_hash));
  if (!cocok) throw createError(401, 'Email atau password salah');

  const refreshToken = crypto.randomBytes(48).toString('hex');
  const sekarang = new Date();
  const kedaluwarsa = new Date(sekarang.getTime() + config.jwt.refreshExpiresDays * 24 * 60 * 60 * 1000); // 7 hari lagi

  // Bersihkan token lama yang sudah kedaluwarsa, lalu simpan yang baru
  await RefreshToken.destroy({ where: { user_id: user.id, expires_at: { [Op.lte]: sekarang } } });
  await RefreshToken.create({ user_id: user.id, token: hashToken(refreshToken), expires_at: kedaluwarsa });

  h.kirim(res, 200, 'Login berhasil', {
    access_token: buatAccessToken(user),
    refresh_token: refreshToken,
    user: h.userResponse(user),
  });
});

// POST /auth/refresh
exports.refresh = h.handle(async (req, res) => {
  const refreshToken = validasi.refreshToken(req.body);

  const rt = await RefreshToken.findOne({
        where: { token: hashToken(refreshToken), expires_at: { [Op.gt]: new Date() } },
    include: [{ model: User, as: 'user' }],
  });
  const user = rt && rt.user;
  if (!user || user.status !== 'aktif') throw createError(401, 'Refresh token tidak valid atau sudah kedaluwarsa');

  h.kirim(res, 200, 'Token berhasil diperbarui', { access_token: buatAccessToken(user), user: h.userResponse(user) });
});

// POST /auth/logout 
exports.logout = h.handle(async (req, res) => {
  const refreshToken = validasi.refreshToken(req.body);
  await RefreshToken.destroy({ where: { token: hashToken(refreshToken), user_id: req.user.id } });
  h.kirim(res, 200, 'Logout berhasil');
});