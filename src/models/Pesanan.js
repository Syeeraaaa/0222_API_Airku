const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Pesanan = sequelize.define(
  'Pesanan',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    produk_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    alamat_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    jumlah: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    total_harga: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    catatan: { type: DataTypes.STRING(255), allowNull: true },
    status: {
      type: DataTypes.ENUM('Menunggu', 'Diproses', 'Diantar', 'Selesai', 'Dibatalkan'),
      allowNull: false,
      defaultValue: 'Menunggu',
    },
    foto_bukti: { type: DataTypes.STRING(255), allowNull: true },
    tanggal_pesan: { type: DataTypes.DATE }, // diisi otomatis oleh MySQL
  },
  { tableName: 'pesanan', timestamps: false },
);

module.exports = Pesanan;
