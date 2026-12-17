const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { User } = require('../models');

function tolak(res, status, message) {
  return res.status(status).json({ success: false, message });
}


async function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return tolak(res, 401, 'Silakan login terlebih dahulu');

  let payload;
  try {
    payload = jwt.verify(token, config.jwt.accessSecret);
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) return tolak(res, 401, 'Token kedaluwarsa');
    return tolak(res, 401, 'Token tidak valid');
  }

  try {
    const user = await User.findByPk(payload.id, { attributes: ['status'] });
    if (!user || user.status !== 'aktif') return tolak(res, 401, 'Token tidak valid');
  } catch (err) {
    return next(err);
  }

  req.user = { id: payload.id, role: payload.role };
  return next();
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return tolak(res, 403, 'Anda tidak memiliki akses');
    return next();
  };
}

module.exports = { authenticate, authorize };
