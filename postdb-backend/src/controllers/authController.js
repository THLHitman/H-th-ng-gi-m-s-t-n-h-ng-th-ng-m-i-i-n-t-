const bcrypt = require('bcrypt');
const jwt    = require('jsonwebtoken');
const { pool } = require('../config/database');
const { asyncHandler } = require('../utils/helpers');

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { ho_ten, so_dien_thoai, email, username, password, dia_chi } = req.body;

  // Validate input
  if (!ho_ten || !so_dien_thoai || !username || !password || !dia_chi) {
    return res.status(400).json({ 
      success: false, 
      message: 'Vui lòng nhập đầy đủ thông tin bắt buộc (họ tên, số điện thoại, username, mật khẩu, địa chỉ)' 
    });
  }

  if (username.length < 3) {
    return res.status(400).json({ 
      success: false, 
      message: 'Tên đăng nhập phải ít nhất 3 ký tự' 
    });
  }

  if (password.length < 6) {
    return res.status(400).json({ 
      success: false, 
      message: 'Mật khẩu phải ít nhất 6 ký tự' 
    });
  }

  // Check if username already exists
  const [existingUser] = await pool.query(
    'SELECT tai_khoan_id FROM tai_khoan WHERE username = ?',
    [username]
  );

  if (existingUser.length > 0) {
    return res.status(400).json({ 
      success: false, 
      message: 'Tên đăng nhập đã tồn tại' 
    });
  }

  try {
    // Get KHACH_HANG role ID
    const [roles] = await pool.query(
      'SELECT vai_tro_id FROM vai_tro WHERE ma_vai_tro = ?',
      ['KHACH_HANG']
    );

    if (!roles.length) {
      return res.status(500).json({ 
        success: false, 
        message: 'Không tìm thấy vai trò khách hàng' 
      });
    }

    const kh_vai_tro_id = roles[0].vai_tro_id;

    // Start transaction
    const conn = await pool.getConnection();
    await conn.beginTransaction();

    try {
      // Create khach_hang record
      const [khResult] = await conn.query(
        `INSERT INTO khach_hang (ma_kh, ho_ten, so_dien_thoai, email, dia_chi, loai_kh, xa_id)
         VALUES (?, ?, ?, ?, ?, 'ca_nhan', 1)`,
        [`KH_${Date.now()}`, ho_ten, so_dien_thoai, email || null, dia_chi]
      );

      const kh_id = khResult.insertId;

      // Hash password
      const password_hash = await bcrypt.hash(password, 12);

      // Create tai_khoan record
      await conn.query(
        `INSERT INTO tai_khoan (username, password_hash, vai_tro_id, khach_hang_id, trang_thai)
         VALUES (?, ?, ?, ?, 'active')`,
        [username, password_hash, kh_vai_tro_id, kh_id]
      );

      await conn.commit();
      conn.release();

      return res.status(201).json({ 
        success: true, 
        message: 'Đăng ký tài khoản thành công. Vui lòng đăng nhập.' 
      });
    } catch (err) {
      await conn.rollback();
      conn.release();
      throw err;
    }
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ 
      success: false, 
      message: 'Lỗi đăng ký tài khoản, vui lòng thử lại' 
    });
  }
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Thiếu username hoặc password' });
  }

  const [rows] = await pool.query(
    `SELECT tk.tai_khoan_id, tk.username, tk.password_hash, tk.trang_thai,
            tk.nhan_vien_id, tk.khach_hang_id,
            vt.ma_vai_tro, vt.ten_vai_tro,
            nv.ho_ten, nv.buu_cuc_id, nv.ten_vi_tri_mo_ta,
            kh.ho_ten AS ho_ten_kh
     FROM tai_khoan tk
     JOIN vai_tro vt ON tk.vai_tro_id = vt.vai_tro_id
     LEFT JOIN nhan_vien nv ON tk.nhan_vien_id = nv.nv_id
     LEFT JOIN khach_hang kh ON tk.khach_hang_id = kh.kh_id
     WHERE tk.username = ?`,
    [username]
  );

  if (!rows.length) {
    return res.status(401).json({ success: false, message: 'Sai username hoặc password' });
  }

  const user = rows[0];

  if (user.trang_thai !== 'active') {
    return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ success: false, message: 'Sai username hoặc password' });
  }

  // Cập nhật lần đăng nhập cuối
  await pool.query(
    'UPDATE tai_khoan SET lan_dang_nhap_cuoi = NOW() WHERE tai_khoan_id = ?',
    [user.tai_khoan_id]
  );

  const token = jwt.sign(
    { tai_khoan_id: user.tai_khoan_id, ma_vai_tro: user.ma_vai_tro },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

  res.json({
    success: true,
    message: 'Đăng nhập thành công',
    token,
    user: {
      tai_khoan_id:    user.tai_khoan_id,
      username:        user.username,
      ho_ten:          user.ho_ten || user.ho_ten_kh,
      ma_vai_tro:      user.ma_vai_tro,
      ten_vai_tro:     user.ten_vai_tro,
      buu_cuc_id:      user.buu_cuc_id,
      ten_vi_tri_mo_ta: user.ten_vi_tri_mo_ta,
    },
  });
});

// GET /api/auth/profile
const getProfile = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT tk.tai_khoan_id, tk.username, tk.ngay_tao, tk.lan_dang_nhap_cuoi,
            vt.ma_vai_tro, vt.ten_vai_tro,
            nv.nv_id, nv.ma_nv, nv.ho_ten, nv.so_dien_thoai,
            nv.ten_vi_tri_mo_ta,
            bc.ma_buu_cuc, bc.ten_buu_cuc,
            kh.kh_id, kh.ma_kh, kh.ho_ten AS ho_ten_kh, kh.dia_chi AS dia_chi_kh
     FROM tai_khoan tk
     JOIN vai_tro vt ON tk.vai_tro_id = vt.vai_tro_id
     LEFT JOIN nhan_vien nv ON tk.nhan_vien_id = nv.nv_id
     LEFT JOIN buu_cuc bc ON nv.buu_cuc_id = bc.buu_cuc_id
     LEFT JOIN khach_hang kh ON tk.khach_hang_id = kh.kh_id
     WHERE tk.tai_khoan_id = ?`,
    [req.user.tai_khoan_id]
  );

  res.json({ success: true, data: rows[0] });
});

// PUT /api/auth/customer/address  (KHACH_HANG only)
const updateCustomerAddress = asyncHandler(async (req, res) => {
  if (req.user.ma_vai_tro !== 'KHACH_HANG') {
    return res.status(403).json({ success: false, message: 'Chỉ khách hàng mới được phép cập nhật địa chỉ' });
  }

  const { dia_chi } = req.body;

  if (!dia_chi || !dia_chi.trim()) {
    return res.status(400).json({ success: false, message: 'Địa chỉ không được để trống' });
  }

  if (!req.user.khach_hang_id) {
    return res.status(400).json({ success: false, message: 'Tài khoản không gắn với hồ sơ khách hàng' });
  }

  const [result] = await pool.query(
    'UPDATE khach_hang SET dia_chi = ? WHERE kh_id = ?',
    [dia_chi.trim(), req.user.khach_hang_id]
  );

  if (!result.affectedRows) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ khách hàng' });
  }

  res.json({ success: true, message: 'Cập nhật địa chỉ thành công', data: { dia_chi } });
});

// PUT /api/auth/change-password
const changePassword = asyncHandler(async (req, res) => {
  const { mat_khau_cu, mat_khau_moi } = req.body;

  if (!mat_khau_cu || !mat_khau_moi) {
    return res.status(400).json({ success: false, message: 'Thiếu mật khẩu cũ hoặc mới' });
  }
  if (mat_khau_moi.length < 6) {
    return res.status(400).json({ success: false, message: 'Mật khẩu mới phải ít nhất 6 ký tự' });
  }

  const [rows] = await pool.query(
    'SELECT password_hash FROM tai_khoan WHERE tai_khoan_id = ?',
    [req.user.tai_khoan_id]
  );

  const valid = await bcrypt.compare(mat_khau_cu, rows[0].password_hash);
  if (!valid) {
    return res.status(400).json({ success: false, message: 'Mật khẩu cũ không đúng' });
  }

  const hash = await bcrypt.hash(mat_khau_moi, 12);
  await pool.query(
    'UPDATE tai_khoan SET password_hash = ? WHERE tai_khoan_id = ?',
    [hash, req.user.tai_khoan_id]
  );

  res.json({ success: true, message: 'Đổi mật khẩu thành công' });
});

module.exports = { login, register, getProfile, changePassword, updateCustomerAddress };
