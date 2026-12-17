const path = require('path');
const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const { sequelize } = require('./models');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.use(cors());
app.use(express.json());


app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));


app.get('/health', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.json({ success: true, message: 'Server dan database berjalan normal', data: { database: 'terhubung' } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Database tidak dapat dihubungi' });
  }
});

app.use('/', routes);


app.use(notFound);
app.use(errorHandler);

async function start() {
  try {
    await sequelize.authenticate();
    console.log('Terhubung ke MySQL');
  } catch (err) {
    console.error('Gagal terhubung ke MySQL:', err.message);
    console.error('Cek MySQL (XAMPP) sudah di-Start dan isi .env sudah benar.');
    process.exit(1);
  }
 
  app.listen(config.port, '0.0.0.0', () => console.log(`AirKu API berjalan di http://localhost:${config.port}`));
}

start();  