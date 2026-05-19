const jwt  = require('jsonwebtoken');
const { pool } = require('../config/database');

// ─── Xác thực JWT ─────────────────────────────────────────
const authenticate = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
    }

    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Lấy thông tin tài khoản từ DB (kiểm tra còn active không)
    const [rows] = await pool.query(
      `SELECT tk.tai_khoan_id, tk.username, tk.trang_thai,
              vt.ma_vai_tro, vt.ten_vai_tro,
              tk.nhan_vien_id, tk.khach_hang_id,
              nv.nv_id, nv.buu_cuc_id, nv.ten_vi_tri_mo_ta, nv.ho_ten
       FROM tai_khoan tk
       JOIN vai_tro vt ON tk.vai_tro_id = vt.vai_tro_id
       LEFT JOIN nhan_vien nv ON tk.nhan_vien_id = nv.nv_id
       WHERE tk.tai_khoan_id = ?`,
      [decoded.tai_khoan_id]
    );

    if (!rows.length || rows[0].trang_thai !== 'active') {
      return res.status(401).json({ success: false, message: 'Tài khoản không hợp lệ hoặc đã bị khóa' });
    }

    req.user = rows[0];
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Phiên đăng nhập đã hết hạn' });
    }
    return res.status(401).json({ success: false, message: 'Token không hợp lệ' });
  }
};

// ─── Kiểm tra vai trò ─────────────────────────────────────
// Dùng: authorize('ADMIN', 'QUAN_LY')
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.ma_vai_tro)) {
      return res.status(403).json({
        success: false,
        message: `Không có quyền. Yêu cầu vai trò: ${roles.join(', ')}`
      });
    }
    next();
  };
};

// ─── Kiểm tra quyền quét mã ───────────────────────────────
const canScan = (req, res, next) => {
  const scanRoles = ['ADMIN', 'KHO', 'SHIPPER'];
  const userRole = req.user?.ma_vai_tro;
  if (!userRole) {
    return res.status(401).json({
      success: false,
      message: 'Không tìm thấy thông tin vai trò người dùng'
    });
  }
  if (!scanRoles.includes(userRole)) {
    return res.status(403).json({
      success: false,
      message: `Tài khoản (vai trò: ${userRole}) không có quyền quét mã đơn hàng`
    });
  }
  next();
};

module.exports = { authenticate, authorize, canScan };
