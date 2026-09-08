const bcrypt    = require('bcrypt');
const { pool }  = require('../config/database');
const { asyncHandler, getPagination, paginatedResponse } = require('../utils/helpers');

// GET /api/tai-khoan  (ADMIN only)
const getDanhSachTaiKhoan = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { ma_vai_tro, trang_thai } = req.query;

  const conditions = ['1=1'];
  const params     = [];

  if (ma_vai_tro) { conditions.push('vt.ma_vai_tro = ?'); params.push(ma_vai_tro); }
  if (trang_thai) { conditions.push('tk.trang_thai = ?'); params.push(trang_thai); }

  const WHERE = 'WHERE ' + conditions.join(' AND ');

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM tai_khoan tk
     JOIN vai_tro vt ON tk.vai_tro_id = vt.vai_tro_id ${WHERE}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT tk.tai_khoan_id, tk.username, tk.trang_thai,
            tk.ngay_tao, tk.lan_dang_nhap_cuoi,
            vt.ma_vai_tro, vt.ten_vai_tro,
            nv.ma_nv, nv.ho_ten, nv.so_dien_thoai,
            bc.ten_buu_cuc,
            kh.ma_kh, kh.ho_ten AS ho_ten_kh
     FROM tai_khoan tk
     JOIN vai_tro vt ON tk.vai_tro_id = vt.vai_tro_id
     LEFT JOIN nhan_vien nv ON tk.nhan_vien_id = nv.nv_id
     LEFT JOIN buu_cuc bc ON nv.buu_cuc_id = bc.buu_cuc_id
     LEFT JOIN khach_hang kh ON tk.khach_hang_id = kh.kh_id
     ${WHERE}
     ORDER BY tk.ngay_tao DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  paginatedResponse(res, rows, total, page, limit);
});

// POST /api/tai-khoan  (ADMIN only)
const createTaiKhoan = asyncHandler(async (req, res) => {
  const { username, password, vai_tro_id, nhan_vien_id, khach_hang_id, ho_ten, buu_cuc_id, so_dien_thoai } = req.body;

  if (!username || !password || !vai_tro_id) {
    return res.status(400).json({ success: false, message: 'Thiếu username, password hoặc vai_tro_id' });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'Mật khẩu phải ít nhất 6 ký tự' });
  }

  // Get role info to check if this is employee or customer
  const [roleRows] = await pool.query(
    'SELECT ma_vai_tro FROM vai_tro WHERE vai_tro_id = ?',
    [vai_tro_id]
  );

  if (!roleRows.length) {
    return res.status(400).json({ success: false, message: 'Vai trò không tồn tại' });
  }

  const roleCode = roleRows[0].ma_vai_tro;
  const isEmployee = ['ADMIN', 'QUAN_LY', 'KHO', 'SHIPPER'].includes(roleCode);

  // If creating employee account, need ho_ten and buu_cuc_id (except ADMIN)
  if (isEmployee && roleCode !== 'ADMIN') {
    if (!ho_ten) {
      return res.status(400).json({ success: false, message: 'Họ tên nhân viên là bắt buộc' });
    }
    if (!buu_cuc_id && roleCode !== 'ADMIN') {
      return res.status(400).json({ success: false, message: 'Bưu cục phụ trách là bắt buộc' });
    }
  }

  const hash = await bcrypt.hash(password, 12);

  try {
    let finalNhanVienId = nhan_vien_id;
    let finalKhachHangId = khach_hang_id;
    
    // If no nhan_vien_id provided and this is an employee role, create nhan_vien record
    if (!finalNhanVienId && isEmployee) {
      // Create nhan_vien record
      const [nvResult] = await pool.query(
        `INSERT INTO nhan_vien (ma_nv, ho_ten, buu_cuc_id, vai_tro_id, so_dien_thoai)
         VALUES (?, ?, ?, ?, ?)`,
        [
          `NV_${Date.now()}`,
          ho_ten,
          buu_cuc_id || null,
          vai_tro_id,
          so_dien_thoai || null
        ]
      );
      finalNhanVienId = nvResult.insertId;
    }

    if (!finalKhachHangId && !isEmployee) {
      const [khResult] = await pool.query(
        `INSERT INTO khach_hang (ma_kh, ho_ten, so_dien_thoai, loai_kh)
         VALUES (?, ?, ?, 'ca_nhan')`,
        [`KH_${Date.now()}`, ho_ten || username, so_dien_thoai || null]
      );
      finalKhachHangId = khResult.insertId;
    }

    await pool.query(
      `INSERT INTO tai_khoan (username, password_hash, vai_tro_id, nhan_vien_id, khach_hang_id)
       VALUES (?,?,?,?,?)`,
      [username, hash, vai_tro_id, finalNhanVienId || null, finalKhachHangId || null]
    );

    res.status(201).json({ 
      success: true, 
      message: `Tạo tài khoản '${username}' thành công`,
      data: {
        username,
        vai_tro_id,
        nhan_vien_id: finalNhanVienId || null,
        khach_hang_id: finalKhachHangId || null
      }
    });
  } catch (err) {
    console.error('createTaiKhoan error:', err);
    return res.status(500).json({ success: false, message: 'Lỗi khi tạo tài khoản' });
  }
});

// PUT /api/tai-khoan/:id/trang-thai  (ADMIN only)
const updateTrangThai = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { trang_thai } = req.body;

  if (!['active', 'locked', 'pending'].includes(trang_thai)) {
    return res.status(400).json({ success: false, message: 'trang_thai không hợp lệ' });
  }

  // Không cho khóa chính mình
  if (parseInt(id) === req.user.tai_khoan_id) {
    return res.status(400).json({ success: false, message: 'Không thể thay đổi trạng thái tài khoản đang đăng nhập' });
  }

  const [result] = await pool.query(
    'UPDATE tai_khoan SET trang_thai = ? WHERE tai_khoan_id = ?',
    [trang_thai, id]
  );

  if (!result.affectedRows) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
  }

  res.json({ success: true, message: `Cập nhật trạng thái thành '${trang_thai}'` });
});

// PUT /api/tai-khoan/:id/reset-password  (ADMIN only)
const resetPassword = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { mat_khau_moi } = req.body;

  if (!mat_khau_moi || mat_khau_moi.length < 6) {
    return res.status(400).json({ success: false, message: 'Mật khẩu mới phải ít nhất 6 ký tự' });
  }

  const hash = await bcrypt.hash(mat_khau_moi, 12);
  const [result] = await pool.query(
    'UPDATE tai_khoan SET password_hash = ? WHERE tai_khoan_id = ?',
    [hash, id]
  );

  if (!result.affectedRows) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
  }

  res.json({ success: true, message: 'Reset mật khẩu thành công' });
});

// PUT /api/tai-khoan/:id/vai-tro  (ADMIN only)
const updateVaiTro = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { vai_tro_id } = req.body;

  if (!vai_tro_id) {
    return res.status(400).json({ success: false, message: 'Thiếu vai_tro_id' });
  }
  if (parseInt(id) === req.user.tai_khoan_id) {
    return res.status(400).json({ success: false, message: 'Không thể thay đổi vai trò của chính mình' });
  }

  // Kiểm tra vai trò hợp lệ
  const [[vaiTro]] = await pool.query('SELECT vai_tro_id FROM vai_tro WHERE vai_tro_id = ?', [vai_tro_id]);
  if (!vaiTro) return res.status(400).json({ success: false, message: 'Vai trò không tồn tại' });

  const [result] = await pool.query(
    'UPDATE tai_khoan SET vai_tro_id = ? WHERE tai_khoan_id = ?',
    [vai_tro_id, id]
  );
  if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });

  res.json({ success: true, message: 'Cập nhật vai trò thành công' });
});

// GET /api/tai-khoan/vai-tro-list  (ADMIN only)
const getVaiTroList = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT vai_tro_id, ma_vai_tro, ten_vai_tro, mo_ta FROM vai_tro ORDER BY vai_tro_id');
  res.json({ success: true, data: rows });
});

// DELETE /api/tai-khoan/:id  (ADMIN only)
const deleteTaiKhoan = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Không cho xóa chính mình
  if (parseInt(id) === req.user.tai_khoan_id) {
    return res.status(400).json({ success: false, message: 'Không thể xóa tài khoản đang đăng nhập' });
  }

  // Lấy thông tin tài khoản trước khi xóa
  const [[taiKhoan]] = await pool.query(
    'SELECT username, nhan_vien_id, khach_hang_id FROM tai_khoan WHERE tai_khoan_id = ?',
    [id]
  );

  if (!taiKhoan) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
  }

  // Xóa tài khoản
  const [result] = await pool.query(
    'DELETE FROM tai_khoan WHERE tai_khoan_id = ?',
    [id]
  );

  if (!result.affectedRows) {
    return res.status(500).json({ success: false, message: 'Xóa tài khoản thất bại' });
  }

  res.json({
    success: true,
    message: `Xóa tài khoản '${taiKhoan.username}' thành công`,
    data: {
      tai_khoan_id: id,
      username: taiKhoan.username
    }
  });
});

module.exports = { getDanhSachTaiKhoan, createTaiKhoan, updateTrangThai, updateVaiTro, resetPassword, getVaiTroList, deleteTaiKhoan };
