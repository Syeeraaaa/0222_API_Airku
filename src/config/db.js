const { Sequelize } = require('sequelize');
const config = require('./env');

const sequelize = new Sequelize(config.db.database, config.db.user, config.db.password, {
  host: config.db.host,
  port: config.db.port,
  dialect: 'mysql',
  logging: false, 
  dialectOptions: {
    // Tanggal dikembalikan sebagai teks apa adanya, mis. "2026-12-21 08:30:00",
    // supaya tidak bergeser karena zona waktu
    dateStrings: true,
    typeCast(field, next) {
      if (['DATETIME', 'DATE', 'TIMESTAMP'].includes(field.type)) return field.string();
      return next();
    },
  },
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
});

module.exports = sequelize;
