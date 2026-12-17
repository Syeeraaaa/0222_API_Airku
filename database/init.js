const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../src/config/env');

async function init() {
  if (config.db.database !== 'airku') {
    console.warn(`DB_NAME di .env adalah "${config.db.database}", tetapi schema.sql memakai "airku".`);
  }

  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

  const conn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true,
  });

  try {
    await conn.query(sql);
    console.log('Skema database berhasil dibuat. Lanjutkan dengan: npm run seed');
  } finally {
    await conn.end();
  }
}

init().catch((err) => {
  console.error('Gagal membuat skema:', err.message || err.code || err);
  process.exit(1);
});