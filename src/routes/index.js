const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');

// ===== Autentikasi =====
const auth = require('../controllers/authController');
router.post('/auth/register', auth.register); 
router.post('/auth/login', auth.login); 
router.post('/auth/refresh', auth.refresh); 
router.post('/auth/logout', authenticate, auth.logout); 

// ===== Produk =====
const produk = require('../controllers/produkController');
router.get('/produk', authenticate, produk.getAll);
router.post('/produk', authenticate, authorize('admin'), produk.create);
router.get('/produk/:id', authenticate, produk.getById);
router.put('/produk/:id', authenticate, authorize('admin'), produk.update);
router.delete('/produk/:id', authenticate, authorize('admin'), produk.remove);

// ===== Upload foto (produk & bukti pengantaran) =====
const upload = require('../controllers/uploadController');
const { uploadFoto } = require('../middleware/upload');
router.post('/upload', authenticate, authorize('admin'), uploadFoto, upload.upload);
// ===== Alamat =====
const alamat = require('../controllers/alamatController');
router.get('/alamat', authenticate, authorize('pelanggan', 'admin'), alamat.getAll);
router.post('/alamat', authenticate, authorize('pelanggan'), alamat.create);
router.put('/alamat/:id', authenticate, authorize('pelanggan'), alamat.update); 
router.delete('/alamat/:id', authenticate, authorize('pelanggan'), alamat.remove);

// ===== Langganan =====
const langganan = require('../controllers/langgananController');
router.get('/langganan', authenticate, authorize('pelanggan', 'admin'), langganan.getAll);
router.post('/langganan', authenticate, authorize('pelanggan'), langganan.create);
router.put('/langganan/:id', authenticate, authorize('pelanggan'), langganan.update); 
router.delete('/langganan/:id', authenticate, authorize('pelanggan'), langganan.remove);

// ===== Pesanan =====
const pesanan = require('../controllers/pesananController');
router.get('/pesanan', authenticate, pesanan.getAll);
router.post('/pesanan', authenticate, authorize('pelanggan'), pesanan.create);
router.get('/pesanan/:id', authenticate, pesanan.getById); 
router.delete('/pesanan/:id', authenticate, authorize('admin'), pesanan.remove);
router.patch('/pesanan/:id/status', authenticate, pesanan.updateStatus); 

// ===== Pelanggan =====
const pelanggan = require('../controllers/pelangganController');
router.get('/pelanggan', authenticate, authorize('admin'), pelanggan.getAll);
router.post('/pelanggan', authenticate, authorize('admin'), pelanggan.create);
router.get('/pelanggan/:id', authenticate, authorize('admin'), pelanggan.getById);
router.put('/pelanggan/:id', authenticate, authorize('admin', 'pelanggan'), pelanggan.update); 
router.delete('/pelanggan/:id', authenticate, authorize('admin'), pelanggan.remove);

module.exports = router;