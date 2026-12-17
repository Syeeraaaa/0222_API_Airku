const sequelize = require('../config/db');
const User = require('./User');
const RefreshToken = require('./RefreshToken');
const Produk = require('./Produk');
const Alamat = require('./Alamat');
const Pesanan = require('./Pesanan');
const Langganan = require('./Langganan');

// Satu user memiliki banyak alamat, pesanan, langganan, dan refresh token
User.hasMany(Alamat, { foreignKey: 'user_id', as: 'alamat' });
User.hasMany(Pesanan, { foreignKey: 'user_id', as: 'pesanan' });
User.hasMany(Langganan, { foreignKey: 'user_id', as: 'langganan' });
User.hasMany(RefreshToken, { foreignKey: 'user_id' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Alamat.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Pesanan: dibuat satu user, berisi satu produk, diantar ke satu alamat
Pesanan.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Pesanan.belongsTo(Produk, { foreignKey: 'produk_id', as: 'produk' });
Pesanan.belongsTo(Alamat, { foreignKey: 'alamat_id', as: 'alamat' });

// Langganan: milik satu user, untuk satu produk dan satu alamat
Langganan.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Langganan.belongsTo(Produk, { foreignKey: 'produk_id', as: 'produk' });
Langganan.belongsTo(Alamat, { foreignKey: 'alamat_id', as: 'alamat' });

module.exports = { sequelize, User, RefreshToken, Produk, Alamat, Pesanan, Langganan };
