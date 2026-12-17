const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { createError } = require('./error');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const EKSTENSI = { 'image/jpeg': '.jpg', 'image/png': '.png' };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EKSTENSI[file.mimetype]}`);
  },
});

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const tipeOk = Boolean(EKSTENSI[file.mimetype]);
  const extOk = ext === '' || ['.jpg', '.jpeg', '.png'].includes(ext);
  if (tipeOk && extOk) return cb(null, true);
  return cb(createError(400, 'Format foto harus JPG atau PNG', { foto: 'Format foto harus JPG atau PNG' }));
}

const uploadFoto = multer({ storage, fileFilter, limits: { fileSize: 2 * 1024 * 1024, files: 1 } }).single('foto');


async function isGambarAsli(filePath) {
  const fh = await fs.promises.open(filePath, 'r');
  try {
    const buf = Buffer.alloc(8);
    await fh.read(buf, 0, 8, 0);
    const jpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const png = buf.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    return jpg || png;
  } finally {
    await fh.close();
  }
}

function fotoAda(nama) {
  return typeof nama === 'string' && /^[A-Za-z0-9_-]+\.(jpg|png)$/.test(nama) && fs.existsSync(path.join(UPLOAD_DIR, nama));
}

module.exports = { uploadFoto, isGambarAsli, fotoAda, UPLOAD_DIR };
