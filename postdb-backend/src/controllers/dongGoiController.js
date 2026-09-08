const { pool } = require('../config/database');
const { asyncHandler } = require('../utils/helpers');
const fs = require('fs');
const path = require('path');

// Đảm bảo thư mục upload tồn tại
const uploadDir = path.join(__dirname, '../../uploads/evidence');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// GET /api/dong-goi/:ma_van_don
const getDonHangDetail = asyncHandler(async (req, res) => {
  const { ma_van_don } = req.params;
  const user = req.user;

  const [rows] = await pool.query(
    `SELECT dh.don_hang_id, dh.ma_van_don, dh.trang_thai, dh.trong_luong_thuc, dh.kh_gui_id,
            dh_ctn.ten_nguoi_nhan, dh_ctn.sdt_nguoi_nhan, dh_ctn.dia_chi_nhan,
            lh.ten_loai AS ten_loai_hang, dv.ten_dich_vu,
            dh.hinh_anh_dong_goi, dh.video_dong_goi, dh.thoi_gian_dong_goi
     FROM don_hang dh
     LEFT JOIN don_hang_chi_tiet_nhan dh_ctn ON dh.don_hang_id = dh_ctn.don_hang_id
     LEFT JOIN loai_hang_hoa lh ON dh.loai_hang_id = lh.loai_hang_id
     LEFT JOIN dich_vu_van_chuyen dv ON dh.dich_vu_id = dv.dich_vu_id
     WHERE dh.ma_van_don = ?`,
    [ma_van_don]
  );

  if (!rows.length) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
  }

  const dh = rows[0];
  if (dh.trang_thai !== 'CHO_LAY') {
    return res.status(400).json({ success: false, message: 'Chỉ đơn hàng ở trạng thái Chờ lấy (CHO_LAY) mới được phép đóng gói' });
  }

  if (user.ma_vai_tro === 'KHACH_HANG' && dh.kh_gui_id !== user.khach_hang_id) {
    return res.status(403).json({ success: false, message: 'Bạn chỉ có quyền xem thông tin đóng gói của đơn hàng của chính mình' });
  }

  res.json({ success: true, data: dh });
});

// POST /api/dong-goi/:ma_van_don/xac-nhan
const xacNhanDongGoi = asyncHandler(async (req, res) => {
  const { ma_van_don } = req.params;
  const user = req.user;

  const [[dh]] = await pool.query(
    'SELECT don_hang_id, trang_thai, kh_gui_id FROM don_hang WHERE ma_van_don = ?',
    [ma_van_don]
  );

  if (!dh) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
  }

  if (dh.trang_thai !== 'CHO_LAY') {
    return res.status(400).json({ success: false, message: 'Chỉ đơn hàng ở trạng thái Chờ lấy (CHO_LAY) mới được phép đóng gói' });
  }

  if (user.ma_vai_tro === 'KHACH_HANG' && dh.kh_gui_id !== user.khach_hang_id) {
    return res.status(403).json({ success: false, message: 'Bạn chỉ có quyền đóng gói đơn hàng của chính mình' });
  }

  // Lấy đường dẫn file upload từ multer
  const hinhAnhFile = req.files?.hinh_anh_dong_goi?.[0];
  const videoFile = req.files?.video_dong_goi?.[0];

  if (!hinhAnhFile || !videoFile) {
    return res.status(400).json({ success: false, message: 'Thiếu hình ảnh hoặc video minh chứng đóng gói' });
  }

  const hinhAnhPath = `/uploads/evidence/${hinhAnhFile.filename}`;
  const videoPath = `/uploads/evidence/${videoFile.filename}`;

  // Lấy bưu cục của nhân viên
  let buuCucId = user.buu_cuc_id || null;
  let tenBuuCuc = '';
  if (buuCucId) {
    const [[bc]] = await pool.query(
      'SELECT ten_buu_cuc FROM buu_cuc WHERE buu_cuc_id = ?',
      [buuCucId]
    );
    tenBuuCuc = bc?.ten_buu_cuc || '';
  }

  let viTriMoTa = '';
  if (user.ma_vai_tro === 'KHACH_HANG') {
    viTriMoTa = `Khách hàng đóng gói — ${user.ho_ten}`;
  } else {
    viTriMoTa = `Đóng gói tại ${tenBuuCuc ? 'Kho ' + tenBuuCuc : 'Trạm đóng gói'} — ${user.ho_ten}`;
  }
  
  const trangThaiSau = user.ma_vai_tro === 'KHACH_HANG' ? dh.trang_thai : 'TAI_KHO';

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const nv_id = user.ma_vai_tro === 'KHACH_HANG' ? null : (user.nv_id || user.nhan_vien_id || null);
    const kh_id = user.ma_vai_tro === 'KHACH_HANG' ? user.khach_hang_id : null;

    // 1. Cập nhật bảng don_hang
    await conn.query(
      `UPDATE don_hang SET
         trang_thai = ?,
         hinh_anh_dong_goi = ?,
         video_dong_goi = ?,
         thoi_gian_dong_goi = NOW(),
         thoi_gian_cap_nhat = NOW()
       WHERE don_hang_id = ?`,
      [trangThaiSau, hinhAnhPath, videoPath, dh.don_hang_id]
    );

    // 2. Ghi lịch sử quét
    await conn.query(
      `INSERT INTO lich_su_quet
         (don_hang_id, nhan_vien_id, khach_hang_id, buu_cuc_id, loai_quet,
          vi_tri_mo_ta, trang_thai_truoc, trang_thai_sau,
          thoi_gian_quet, ghi_chu)
       VALUES (?, ?, ?, ?, 'DONG_GOI', ?, ?, ?, NOW(), 'Camera ghi hình thực tế')`,
      [
        dh.don_hang_id,
        nv_id,
        kh_id,
        buuCucId,
        viTriMoTa,
        dh.trang_thai,
        trangThaiSau
      ]
    );

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  res.json({
    success: true,
    message: 'Xác nhận đóng gói và cập nhật đơn hàng thành công',
    data: {
      trang_thai: trangThaiSau,
      hinh_anh_dong_goi: hinhAnhPath,
      video_dong_goi: videoPath
    }
  });
});

module.exports = { getDonHangDetail, xacNhanDongGoi };
