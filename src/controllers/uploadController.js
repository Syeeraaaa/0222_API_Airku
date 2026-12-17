const fs = require('fs');
const { createError } = require('../middleware/error');
const { isGambarAsli } = require('../middleware/upload');
const h = require('../utils/helper');

exports.upload = h.handle(async (req, res) => {
  if (!req.file) throw createError(400, 'Foto wajib dipilih', { foto: 'Foto wajib dipilih' });

  
  if (!(await isGambarAsli(req.file.path))) {
    await fs.promises.unlink(req.file.path).catch(() => {});
    throw createError(400, 'Format foto harus JPG atau PNG', { foto: 'Format foto harus JPG atau PNG' });
  }

  h.kirim(res, 201, 'Foto berhasil diunggah', {
    nama_file: req.file.filename,
    url: `/uploads/${req.file.filename}`,
  });
});