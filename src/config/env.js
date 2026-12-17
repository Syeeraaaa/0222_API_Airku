require('dotenv').config();

const wajib = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_ACCESS_SECRET'];
const kosong = wajib.filter((key) => !process.env[key]);
if (kosong.length > 0) {
  console.error(`Variabel .env belum diisi: ${kosong.join(', ')}`);
  process.exit(1);
}

const config = {
  port: Number(process.env.PORT) || 3000,
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    accessExpiresIn: '15m', // untuk access token 15 menit
    refreshExpiresDays: 7, //untuk refresh token 7 hari
  },
  admin: {
    nama: process.env.ADMIN_NAMA || 'Admin Depot',
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    noHp: process.env.ADMIN_NO_HP,
  },
};

module.exports = config;
