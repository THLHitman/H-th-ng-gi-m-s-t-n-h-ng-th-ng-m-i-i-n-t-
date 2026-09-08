const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { authenticate, authorize } = require('../middleware/auth');
const { getDonHangDetail, xacNhanDongGoi } = require('../controllers/dongGoiController');

// Cấu hình Multer để lưu trữ hình ảnh và video đóng gói
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/evidence'));
  },
  filename: (req, file, cb) => {
    // Định dạng tên file: [ma_van_don]-[fieldname]-[timestamp].[ext]
    const { ma_van_don } = req.params;
    let ext = path.extname(file.originalname);
    if (!ext) {
      ext = file.fieldname === 'video_dong_goi' ? '.webm' : '.jpg';
    }
    cb(null, `${ma_van_don}-${file.fieldname}-${Date.now()}${ext}`);
  }
});

const upload = multer({ storage });

// Yêu cầu xác thực tài khoản cho tất cả các tuyến đường
router.use(authenticate);

router.get('/:ma_van_don', authorize('ADMIN', 'KHACH_HANG'), getDonHangDetail);

router.post(
  '/:ma_van_don/xac-nhan',
  authorize('ADMIN', 'KHACH_HANG'),
  upload.fields([
    { name: 'hinh_anh_dong_goi', maxCount: 1 },
    { name: 'video_dong_goi', maxCount: 1 }
  ]),
  xacNhanDongGoi
);

module.exports = router;
