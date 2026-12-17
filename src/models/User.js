const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    nama: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    password_hash: { type: DataTypes.STRING(255), allowNull: false },
    no_hp: { type: DataTypes.STRING(15), allowNull: false },
    role: { type: DataTypes.ENUM('admin', 'pelanggan'), allowNull: false, defaultValue: 'pelanggan' },
    status: { type: DataTypes.ENUM('aktif', 'nonaktif'), allowNull: false, defaultValue: 'aktif' },
    created_at: { type: DataTypes.DATE }, 
  },
  {
    tableName: 'user',
    timestamps: false, 
  },
);

module.exports = User;
