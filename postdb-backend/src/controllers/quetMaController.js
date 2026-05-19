const { pool } = require('../config/database');
const { asyncHandler } = require('../utils/helpers');

// ─── Map loại quét → trạng thái mới ──────────────────────
const TRANG_THAI_MAP = {
  QUET_KHO_NHAP:  'TAI_KHO',
  QUET_KHO_XUAT:  'DANG_VAN_CHUYEN',
  QUET_SHIP_NHAN: 'DANG_PHAT',
  QUET_SHIP_GIAO: 'DA_GIAO',
  QUET_THAT_BAI:  'GIAO_THAT_BAI',
};

// ─── Sinh mô tả vị trí theo loại quét + vai trò ───────────
function buildViTriMoTa(loaiQuet, user, tenBuuCuc) {
  switch (loaiQuet) {
    case 'QUET_KHO_NHAP':
      return `Kho ${tenBuuCuc}`;
    case 'QUET_KHO_XUAT':
      return `Xuất kho ${tenBuuCuc} — ${user.ho_ten}`;
    case 'QUET_SHIP_NHAN':
      return `Shipper ${user.ho_ten} — ${user.ten_vi_tri_mo_ta || ''}`.trim();
    case 'QUET_SHIP_GIAO':
      return `Đã giao thành công — ${user.ho_ten} (${user.ten_vi_tri_mo_ta || ''})`.trim();
    case 'QUET_THAT_BAI':
      return `Giao thất bại — ${user.ho_ten}`;
    default:
      return '';
  }
}

// POST /api/quet-ma
const quetMa = asyncHandler(async (req, res) => {
  const { ma_van_don, loai_quet, gps_lat, gps_lng, ghi_chu } = req.body;
  const user = req.user;

  // ── Validate ─────────────────────────────────────────────
  if (!ma_van_don || !loai_quet) {
    return res.status(400).json({ success: false, message: 'Thiếu ma_van_don hoặc loai_quet' });
  }
  if (!TRANG_THAI_MAP[loai_quet]) {
    return res.status(400).json({ success: false, message: `loai_quet không hợp lệ: ${loai_quet}` });
  }

  // ── Kiểm tra quyền theo vai trò ──────────────────────────
  const khoQuets    = ['QUET_KHO_NHAP', 'QUET_KHO_XUAT'];
  const shipperQuets = ['QUET_SHIP_NHAN', 'QUET_SHIP_GIAO', 'QUET_THAT_BAI'];

  if (user.ma_vai_tro === 'KHO' && !khoQuets.includes(loai_quet)) {
    return res.status(403).json({ success: false, message: 'Nhân viên kho chỉ được quét nhập/xuất kho' });
  }
  if (user.ma_vai_tro === 'SHIPPER' && !shipperQuets.includes(loai_quet)) {
    return res.status(403).json({ success: false, message: 'Shipper chỉ được quét phát hàng' });
  }

  // ── Lấy thông tin đơn hàng ───────────────────────────────
  const [[dh]] = await pool.query(
    `SELECT dh.don_hang_id, dh.trang_thai, dh.buu_cuc_dich_id
     FROM don_hang dh
     WHERE dh.ma_van_don = ?`,
    [ma_van_don]
  );

  if (!dh) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy mã vận đơn' });
  }

  // ── Lấy bưu cục của nhân viên ────────────────────────────
  let buuCucId  = user.buu_cuc_id || null;
  let tenBuuCuc = '';

  if (buuCucId) {
    const [[bc]] = await pool.query(
      'SELECT ten_buu_cuc FROM buu_cuc WHERE buu_cuc_id = ?', [buuCucId]
    );
    tenBuuCuc = bc?.ten_buu_cuc || '';
  }

  // ── Build vị trí mô tả ───────────────────────────────────
  const viTriMoTa    = buildViTriMoTa(loai_quet, user, tenBuuCuc);
  const trangThaiMoi = TRANG_THAI_MAP[loai_quet];

  // ── Ghi lịch sử quét + cập nhật đơn trong 1 transaction ─
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const nv_id = user.nv_id || user.nhan_vien_id; // Hỗ trợ cả field mới và cũ

    // 1. Insert lịch sử
    await conn.query(
      `INSERT INTO lich_su_quet
         (don_hang_id, nhan_vien_id, buu_cuc_id, loai_quet,
          vi_tri_mo_ta, trang_thai_truoc, trang_thai_sau,
          gps_lat, gps_lng, ghi_chu)
       VALUES (?,?,?,?, ?,?,?, ?,?,?)`,
      [
        dh.don_hang_id, nv_id, buuCucId, loai_quet,
        viTriMoTa, dh.trang_thai, trangThaiMoi,
        gps_lat || null, gps_lng || null, ghi_chu || null,
      ]
    );

    // 2. Cập nhật đơn hàng
    await conn.query(
      `UPDATE don_hang SET
         trang_thai        = ?,
         vi_tri_hien_tai   = ?,
         quet_boi_nv_id    = ?,
         thoi_gian_cap_nhat = NOW()
       WHERE don_hang_id = ?`,
      [trangThaiMoi, viTriMoTa, nv_id, dh.don_hang_id]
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
    message: 'Quét mã thành công',
    data: {
      ma_van_don,
      trang_thai_cu:  dh.trang_thai,
      trang_thai_moi: trangThaiMoi,
      vi_tri_hien_tai: viTriMoTa,
    },
  });
});

// GET /api/quet-ma/lich-su/:ma_van_don
const getLichSuQuet = asyncHandler(async (req, res) => {
  const { ma_van_don } = req.params;

  const [[dh]] = await pool.query(
    'SELECT don_hang_id FROM don_hang WHERE ma_van_don = ?', [ma_van_don]
  );
  if (!dh) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });

  const [rows] = await pool.query(
    `SELECT lsq.lich_su_id, lsq.loai_quet, lsq.vi_tri_mo_ta,
            lsq.trang_thai_truoc, lsq.trang_thai_sau,
            lsq.gps_lat, lsq.gps_lng,
            lsq.thoi_gian_quet, lsq.ghi_chu,
            nv.ma_nv, nv.ho_ten AS nv_ho_ten,
            vt.ten_vai_tro,
            bc.ten_buu_cuc
     FROM lich_su_quet lsq
     JOIN nhan_vien nv ON lsq.nhan_vien_id = nv.nv_id
     JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id
     LEFT JOIN buu_cuc bc ON lsq.buu_cuc_id = bc.buu_cuc_id
     WHERE lsq.don_hang_id = ?
     ORDER BY lsq.thoi_gian_quet ASC`,
    [dh.don_hang_id]
  );

  res.json({ success: true, data: rows });
});

module.exports = { quetMa, getLichSuQuet };
