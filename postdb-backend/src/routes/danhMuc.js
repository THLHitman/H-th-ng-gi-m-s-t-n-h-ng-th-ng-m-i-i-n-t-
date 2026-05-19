const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  getTinhThanh, getXaPhuong,
  getBuuCuc, getBuuCucById, createBuuCuc, geocode, autocompleteDiaChi, getDiaChiChiTiet,
  getLoaiHang, getDichVu, getNhanVien, getStaticMap,
} = require('../controllers/danhMucController');

// Route công khai (không cần đăng nhập) — dùng cho trang tra cứu
router.post('/static-map',      getStaticMap);

// Danh mục đọc — mọi người đã login đều xem được
router.use(authenticate);

router.get('/tinh-thanh',       getTinhThanh);
router.get('/xa-phuong',        getXaPhuong);
router.get('/buu-cuc',          getBuuCuc);
router.get('/buu-cuc/:id',      getBuuCucById);
router.post('/geocode',         authorize('ADMIN'), geocode);
router.get('/dia-chi-goi-y',    authorize('ADMIN'), autocompleteDiaChi);
router.get('/dia-chi-chi-tiet', authorize('ADMIN'), getDiaChiChiTiet);
router.post('/buu-cuc',         authorize('ADMIN'), createBuuCuc);
router.get('/loai-hang',        getLoaiHang);
router.get('/dich-vu',          getDichVu);
router.get('/nhan-vien',        authorize('ADMIN', 'QUAN_LY'), getNhanVien);


module.exports = router;
