const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  getDonHangList, getDonHangByMa,
  createDonHang,  updateDonHang,
  trackDonHang, createDonHangCustomer, dieuPhoiDonHang, autoDieuPhoiTatCa
} = require('../controllers/donHangController');

// Route công khai (không cần đăng nhập)
router.post('/track', trackDonHang);

// Tất cả route còn lại đều yêu cầu đăng nhập
router.use(authenticate);

router.get('/',                    getDonHangList);
router.post('/',                   authorize('ADMIN', 'KHO', 'QUAN_LY'), createDonHang);
router.post('/customer',           authorize('KHACH_HANG'), createDonHangCustomer);
router.get('/:ma_van_don',         getDonHangByMa);
router.put('/:ma_van_don',         authorize('ADMIN', 'KHO'),            updateDonHang);
router.put('/:ma_van_don/dieu-phoi', authorize('ADMIN', 'QUAN_LY'),      dieuPhoiDonHang);
router.post('/auto-dieu-phoi',     authorize('ADMIN', 'QUAN_LY'),      autoDieuPhoiTatCa);

module.exports = router;
