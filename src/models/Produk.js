const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Produk = sequelize.define(
  'Produk',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    nama: { type: DataTypes.STRING(100), allowNull: false },
    jenis: { type: DataTypes.ENUM('Galon Isi Ulang', 'Galon Baru', 'Segel/Tutup'), allowNull: false },
    deskripsi: { type: DataTypes.TEXT, allowNull: true },
    harga: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    stok: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    foto: { type: DataTypes.STRING(255), allowNull: true },
    status: { type: DataTypes.ENUM('aktif', 'nonaktif'), allowNull: false, defaultValue: 'aktif' },
  },
  { tableName: 'produk', timestamps: false },
);

module.exports = Produk;
