const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  getDanhSachTaiKhoan, createTaiKhoan,
  updateTrangThai, updateVaiTro,
  resetPassword, getVaiTroList, deleteTaiKhoan,
} = require('../controllers/taiKhoanController');

router.use(authenticate, authorize('ADMIN'));

router.get('/',                          getDanhSachTaiKhoan);
router.get('/vai-tro-list',              getVaiTroList);
router.post('/',                         createTaiKhoan);
router.put('/:id/trang-thai',            updateTrangThai);
router.put('/:id/vai-tro',              updateVaiTro);
router.put('/:id/reset-password',        resetPassword);
router.delete('/:id',                    deleteTaiKhoan);

module.exports = router;
