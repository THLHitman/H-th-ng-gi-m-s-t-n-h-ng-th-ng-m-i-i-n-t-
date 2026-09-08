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

// ─── Map trạng thái → màu badge (dùng ở phan-loai) ───────
const TRANG_THAI_LABEL = {
  CHO_LAY:          'Chờ lấy hàng',
  DANG_LAY:         'Đang lấy hàng',
  TAI_KHO:          'Tại kho',
  DANG_VAN_CHUYEN:  'Đang vận chuyển',
  DANG_PHAT:        'Đang phát',
  DA_GIAO:          'Đã giao',
  GIAO_THAT_BAI:    'Giao thất bại',
  DA_TRA_VE:        'Đã trả về',
};

// ─── Sinh mô tả vị trí theo loại quét + vai trò ───────────
function buildViTriMoTa(loaiQuet, user, tenBuuCuc) {
  switch (loaiQuet) {
    case 'QUET_KHO_NHAP':
      return `Kho ${tenBuuCuc}`;
    case 'QUET_KHO_XUAT':
      return `Xuất kho ${tenBuuCuc} — ${user.ho_ten}`;
    case 'QUET_SHIP_NHAN':
      return `Shipper ${user.ho_ten}`;
    case 'QUET_SHIP_GIAO':
      return `Đã giao thành công — ${user.ho_ten}`;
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
    `SELECT dh.don_hang_id, dh.trang_thai, dh.buu_cuc_dich_id,
            lh.ten_loai AS ten_loai_hang, lh.ma_loai,
            tt.ten_tinh AS tinh_dich, tt.ma_tinh,
            bc.ten_buu_cuc AS buu_cuc_dich,
            dh_ctn.ten_nguoi_nhan, dh_ctn.sdt_nguoi_nhan
     FROM don_hang dh
     LEFT JOIN loai_hang_hoa lh ON dh.loai_hang_id = lh.loai_hang_id
     LEFT JOIN buu_cuc bc ON dh.buu_cuc_dich_id = bc.buu_cuc_id
     LEFT JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi
     LEFT JOIN xa_phuong xa ON dc.xa_id = xa.xa_id
     LEFT JOIN tinh_thanh tt ON xa.tinh_id = tt.tinh_id
     LEFT JOIN don_hang_chi_tiet_nhan dh_ctn ON dh.don_hang_id = dh_ctn.don_hang_id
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
         thoi_gian_cap_nhat = NOW()
       WHERE don_hang_id = ?`,
      [trangThaiMoi, dh.don_hang_id]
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
      trang_thai_cu:       dh.trang_thai,
      trang_thai_cu_label: TRANG_THAI_LABEL[dh.trang_thai] || dh.trang_thai,
      trang_thai_moi:      trangThaiMoi,
      trang_thai_moi_label: TRANG_THAI_LABEL[trangThaiMoi] || trangThaiMoi,
      vi_tri_hien_tai:     viTriMoTa,
      // Thông tin phân loại
      loai_hang: {
        ten_loai:   dh.ten_loai_hang || '',
        icon_emoji: '📦',
        ma_loai:    dh.ma_loai || '',
        mau:        '#6366f1',
      },
      khu_vuc: {
        ten_tinh: dh.tinh_dich || '',
        ma_tinh:  dh.ma_tinh || '',
      },
      buu_cuc_dich:   dh.buu_cuc_dich || '',
      buu_cuc_dich_id: dh.buu_cuc_dich_id,
      buu_cuc_hien_tai_id: buuCucId,
      nguoi_nhan:     dh.ten_nguoi_nhan || '',
      sdt_nguoi_nhan: dh.sdt_nguoi_nhan || '',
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
            COALESCE(nv.ma_nv, kh.ma_kh) AS ma_nv, 
            COALESCE(nv.ho_ten, kh.ho_ten) AS nv_ho_ten,
            COALESCE(vt.ten_vai_tro, 'Khách hàng') AS ten_vai_tro,
            bc.ten_buu_cuc
     FROM lich_su_quet lsq
     LEFT JOIN nhan_vien nv ON lsq.nhan_vien_id = nv.nv_id
     LEFT JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id
     LEFT JOIN khach_hang kh ON lsq.khach_hang_id = kh.kh_id
     LEFT JOIN buu_cuc bc ON lsq.buu_cuc_id = bc.buu_cuc_id
     WHERE lsq.don_hang_id = ?
     ORDER BY lsq.thoi_gian_quet ASC`,
    [dh.don_hang_id]
  );

  res.json({ success: true, data: rows });
});

// GET /api/quet-ma/phan-loai — Thống kê hàng cần phân loại tại kho (theo bưu cục nhân viên)
const getPhanLoai = asyncHandler(async (req, res) => {
  const user = req.user;

  // Xác định bưu cục cần xem (ADMIN/QUAN_LY có thể xem theo query, KHO thì dùng bưu cục mình)
  let buuCucId = user.buu_cuc_id || null;
  const { buu_cuc_id: qBuuCucId, trang_thai: qTrangThai } = req.query;

  if ((user.ma_vai_tro === 'ADMIN' || user.ma_vai_tro === 'QUAN_LY') && qBuuCucId) {
    buuCucId = qBuuCucId;
  }

  // Trạng thái cần phân loại (mặc định: TAI_KHO + DANG_VAN_CHUYEN)
  const trangThaiFilter = qTrangThai
    ? [qTrangThai]
    : ['TAI_KHO', 'DANG_VAN_CHUYEN', 'CHO_LAY'];

  const placeholders = trangThaiFilter.map(() => '?').join(',');
  const params = [...trangThaiFilter];

  let whereExtra = '';
  if (buuCucId) {
    whereExtra = ' AND dh.buu_cuc_dich_id = ?';
    params.push(buuCucId);
  }

  // Thống kê tổng hợp: số lượng đơn theo loại hàng × khu vực (tỉnh đích)
  const [rows] = await pool.query(
    `SELECT
       lh.loai_hang_id,
       lh.ma_loai,
       lh.ten_loai AS ten_loai_hang,
       tt.ma_tinh,
       tt.ten_tinh,
       dh.trang_thai,
       COUNT(*) AS so_luong,
       GROUP_CONCAT(dh.ma_van_don ORDER BY dh.thoi_gian_tao DESC SEPARATOR ',') AS ds_ma_van_don
     FROM don_hang dh
     LEFT JOIN loai_hang_hoa lh ON dh.loai_hang_id = lh.loai_hang_id
     LEFT JOIN buu_cuc bc ON dh.buu_cuc_dich_id = bc.buu_cuc_id
     LEFT JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi
     LEFT JOIN xa_phuong xa ON dc.xa_id = xa.xa_id
     LEFT JOIN tinh_thanh tt ON xa.tinh_id = tt.tinh_id
     WHERE dh.trang_thai IN (${placeholders})${whereExtra}
     GROUP BY lh.loai_hang_id, lh.ma_loai, lh.ten_loai,
              tt.ma_tinh, tt.ten_tinh, dh.trang_thai
     ORDER BY so_luong DESC, tt.ten_tinh, lh.ten_loai`,
    params
  );

  // Tổng số đơn
  const tongDon = rows.reduce((sum, r) => sum + Number(r.so_luong), 0);

  // Nhóm theo khu vực (tỉnh)
  const khuVucMap = {};
  const loaiHangMap = {};

  rows.forEach(r => {
    const maTinh = r.ma_tinh || 'KHAC';
    const tenTinh = r.ten_tinh || 'Không xác định';
    if (!khuVucMap[maTinh]) {
      khuVucMap[maTinh] = { ma_tinh: maTinh, ten_tinh: tenTinh, tong: 0, theo_loai_hang: [] };
    }
    khuVucMap[maTinh].tong += Number(r.so_luong);
    khuVucMap[maTinh].theo_loai_hang.push({
      ma_loai:    r.ma_loai,
      ten_loai:   r.ten_loai_hang || 'Chưa phân loại',
      icon_emoji: '📦',
      mau:        '#6366f1',
      trang_thai: r.trang_thai,
      so_luong:   Number(r.so_luong),
    });

    // Cũng nhóm theo loại hàng
    const maLoai = r.ma_loai || 'KHAC';
    if (!loaiHangMap[maLoai]) {
      loaiHangMap[maLoai] = {
        ma_loai:    r.ma_loai,
        ten_loai:   r.ten_loai_hang || 'Chưa phân loại',
        icon_emoji: '📦',
        mau:        '#6366f1',
        tong:       0,
        theo_khu_vuc: [],
      };
    }
    loaiHangMap[maLoai].tong += Number(r.so_luong);
    loaiHangMap[maLoai].theo_khu_vuc.push({
      ma_tinh:    maTinh,
      ten_tinh:   tenTinh,
      trang_thai: r.trang_thai,
      so_luong:   Number(r.so_luong),
    });
  });

  res.json({
    success: true,
    data: {
      tong_don:     tongDon,
      theo_khu_vuc: Object.values(khuVucMap).sort((a, b) => b.tong - a.tong),
      theo_loai_hang: Object.values(loaiHangMap).sort((a, b) => b.tong - a.tong),
      chi_tiet:     rows,
    },
  });
});

module.exports = { quetMa, getLichSuQuet, getPhanLoai };
