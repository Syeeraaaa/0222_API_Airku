const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Alamat = sequelize.define(
  'Alamat',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    label: { type: DataTypes.STRING(50), allowNull: false },
    alamat_lengkap: { type: DataTypes.STRING(255), allowNull: false },
    catatan: { type: DataTypes.STRING(255), allowNull: true },
    is_utama: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { tableName: 'alamat', timestamps: false },
);

module.exports = Alamat;
