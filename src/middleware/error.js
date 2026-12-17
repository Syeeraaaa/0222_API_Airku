function createError(status, message, errors = null) {
  const err = new Error(message);
  err.status = status;
  err.errors = errors;
  return err;
}

function gagal(res, status, message, errors = null) {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(status).json(body);
}

function notFound(req, res) {
  return gagal(res, 404, 'Endpoint tidak ditemukan');
}

function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') return gagal(res, 400, 'Format JSON tidak valid');

  if (err.name === 'MulterError') {
    const pesan = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran foto maksimal 2 MB' : 'Kirim satu foto pada field "foto"';
    return gagal(res, 400, pesan, { foto: pesan });
  }

  if (err.status && err.status < 500) return gagal(res, err.status, err.message, err.errors);

  if (err.name === 'SequelizeValidationError') return gagal(res, 400, 'Data tidak valid');

  const kode = (err.original && err.original.code) || err.code;
  if (kode === 'ER_DATA_TOO_LONG') return gagal(res, 400, 'Data yang dikirim terlalu panjang');
  if (kode === 'ER_WARN_DATA_OUT_OF_RANGE' || kode === 'ER_DATA_OUT_OF_RANGE') {
    return gagal(res, 400, 'Nilai angka terlalu besar');
  }
  if (kode === 'ER_ROW_IS_REFERENCED_2') return gagal(res, 400, 'Data masih dipakai oleh data lain');

  console.error(`[${req.method} ${req.originalUrl}]`, err.message);
  return gagal(res, 500, 'Terjadi kesalahan pada server');
}

module.exports = { createError, notFound, errorHandler };
