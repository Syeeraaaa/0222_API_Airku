const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Langganan = sequelize.define(
  'Langganan',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    produk_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    alamat_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    jumlah: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    frekuensi: { type: DataTypes.ENUM('harian', 'mingguan'), allowNull: false },
    hari: {
      type: DataTypes.ENUM('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'),
      allowNull: true, // kosong untuk langganan harian
    },
    tanggal_mulai: { type: DataTypes.DATEONLY, allowNull: false },
    status: { type: DataTypes.ENUM('Aktif', 'Jeda', 'Berhenti'), allowNull: false, defaultValue: 'Aktif' },
    terakhir_dipesan: { type: DataTypes.DATEONLY, allowNull: true },
  },
  { tableName: 'langganan', timestamps: false },
);

module.exports = Langganan;
