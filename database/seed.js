const bcrypt = require('bcryptjs');
const { sequelize, User } = require('../src/models');
const config = require('../src/config/env');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NO_HP_REGEX = /^[0-9]{10,15}$/;

async function seed() {
  const { nama, email, password, noHp } = config.admin;

  if (!email || !EMAIL_REGEX.test(email)) throw new Error('ADMIN_EMAIL kosong atau formatnya tidak valid');
  if (!password || password.length < 8) throw new Error('ADMIN_PASSWORD minimal 8 karakter');
  if (!noHp || !NO_HP_REGEX.test(noHp)) throw new Error('ADMIN_NO_HP harus angka 10 sampai 15 digit');

  if (await User.findOne({ where: { email } })) {
    console.log(`Admin ${email} sudah ada, seed dilewati.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({ nama, email, password_hash: passwordHash, no_hp: noHp, role: 'admin', status: 'aktif' });
  console.log(`Admin ${email} berhasil dibuat.`);
}

seed()
  .catch((err) => {
    const kode = (err.original && err.original.code) || err.code;
    console.error('Seed gagal:', err.message || kode || err);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());