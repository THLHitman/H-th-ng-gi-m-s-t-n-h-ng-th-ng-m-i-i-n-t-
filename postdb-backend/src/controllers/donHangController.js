const { pool } = require('../config/database');
const { asyncHandler, generateMaVanDon, parseMaVanDon, getPagination, paginatedResponse } = require('../utils/helpers');
const vietmapService = require('../services/vietmap.service');

// ─── Base query JOIN đầy đủ ───────────────────────────────
const BASE_SELECT = `
  SELECT
    dh.don_hang_id, dh.ma_van_don, dh.seg_random, dh.seq_num,
    dh.ma_xa_dich, dh.ma_kho_dich,
    dh.ten_nguoi_nhan, dh.sdt_nguoi_nhan, dh.dia_chi_nhan,
    dh.trong_luong_thuc, dh.trong_luong_quy_doi,
    dh.cuoc_phi, dh.cod_tien_thu, dh.ghi_chu,
    dh.trang_thai, dh.vi_tri_hien_tai,
    dh.thoi_gian_tao, dh.thoi_gian_cap_nhat,
    -- Người gửi
    kh_gui.kh_id AS gui_kh_id, kh_gui.ma_kh AS gui_ma_kh,
    kh_gui.ho_ten AS gui_ho_ten, kh_gui.so_dien_thoai AS gui_sdt,
    -- Người nhận (KH đã đăng ký)
    kh_nhan.ho_ten AS nhan_ho_ten_kh,
    -- Bưu cục đích
    bc.buu_cuc_id AS bc_id, bc.ma_buu_cuc, bc.ten_buu_cuc, bc.loai_buu_cuc,
    bc.lat AS bc_dest_lat, bc.lng AS bc_dest_lng, bc.dia_chi AS bc_dest_dia_chi,
    -- Xã đích
    xa.ma_xa, xa.ten_xa, xa.cap AS xa_cap,
    -- Tỉnh đích
    tt.ma_tinh, tt.ten_tinh,
    -- Xã giao hàng
    xa_nhan.ma_xa AS xa_nhan_ma, xa_nhan.ten_xa AS xa_nhan_ten,
    -- Loại hàng
    lh.ma_loai, lh.ten_loai, lh.icon_emoji, lh.mau_hien_thi,
    -- Dịch vụ
    dv.ma_dich_vu, dv.ten_dich_vu,
    -- NV quét gần nhất
    nv.ma_nv AS quet_ma_nv, nv.ho_ten AS quet_ho_ten,
    vt.ten_vai_tro AS quet_vai_tro
  FROM don_hang dh
  LEFT JOIN khach_hang        kh_gui  ON dh.kh_gui_id        = kh_gui.kh_id
  LEFT JOIN khach_hang        kh_nhan ON dh.kh_nhan_id       = kh_nhan.kh_id
  LEFT JOIN buu_cuc           bc      ON dh.buu_cuc_dich_id  = bc.buu_cuc_id
  LEFT JOIN xa_phuong         xa      ON bc.xa_id            = xa.xa_id
  LEFT JOIN tinh_thanh        tt      ON xa.tinh_id          = tt.tinh_id
  LEFT JOIN xa_phuong         xa_nhan ON dh.xa_nhan_id       = xa_nhan.xa_id
  LEFT JOIN loai_hang_hoa     lh      ON dh.loai_hang_id     = lh.loai_hang_id
  LEFT JOIN dich_vu_van_chuyen dv     ON dh.dich_vu_id       = dv.dich_vu_id
  LEFT JOIN nhan_vien         nv      ON dh.quet_boi_nv_id   = nv.nv_id
  LEFT JOIN vai_tro           vt      ON nv.vai_tro_id       = vt.vai_tro_id
`;

// ─── Lọc đơn theo vai trò ─────────────────────────────────
function buildRoleFilter(user) {
  if (user.ma_vai_tro === 'ADMIN' || user.ma_vai_tro === 'QUAN_LY') {
    return { where: '1=1', params: [] };
  }
  if (user.ma_vai_tro === 'KHO') {
    // Kho chỉ thấy đơn tại bưu cục mình
    return { where: 'dh.buu_cuc_dich_id = ?', params: [user.buu_cuc_id] };
  }
  if (user.ma_vai_tro === 'SHIPPER') {
    // Shipper thấy đơn mình đang mang hoặc đã quét
    return { where: 'dh.quet_boi_nv_id = ?', params: [user.nhan_vien_id] };
  }
  if (user.ma_vai_tro === 'KHACH_HANG') {
    // KH chỉ thấy đơn của mình
    return { where: '(dh.kh_gui_id = ? OR dh.kh_nhan_id = ?)', params: [user.khach_hang_id, user.khach_hang_id] };
  }
  return { where: '1=0', params: [] };
}

// GET /api/don-hang
const getDonHangList = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { trang_thai, ma_tinh, keyword } = req.query;
  const roleFilter = buildRoleFilter(req.user);

  const conditions = [roleFilter.where];
  const params     = [...roleFilter.params];

  if (trang_thai) { conditions.push('dh.trang_thai = ?'); params.push(trang_thai); }
  if (ma_tinh)    { conditions.push('tt.ma_tinh = ?');   params.push(ma_tinh); }
  if (keyword)    {
    conditions.push('(dh.ma_van_don LIKE ? OR dh.ten_nguoi_nhan LIKE ? OR dh.sdt_nguoi_nhan LIKE ?)');
    const kw = `%${keyword}%`;
    params.push(kw, kw, kw);
  }

  const WHERE = 'WHERE ' + conditions.join(' AND ');

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM don_hang dh
     LEFT JOIN buu_cuc bc ON dh.buu_cuc_dich_id = bc.buu_cuc_id
     LEFT JOIN xa_phuong xa ON bc.xa_id = xa.xa_id
     LEFT JOIN tinh_thanh tt ON xa.tinh_id = tt.tinh_id
     LEFT JOIN nhan_vien nv ON dh.quet_boi_nv_id = nv.nv_id
     ${WHERE}`,
    params
  );

  const [rows] = await pool.query(
    `${BASE_SELECT} ${WHERE}
     ORDER BY dh.thoi_gian_tao DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  paginatedResponse(res, rows, total, page, limit);
});

// GET /api/don-hang/:ma_van_don
const getDonHangByMa = asyncHandler(async (req, res) => {
  const { ma_van_don } = req.params;

  const [rows] = await pool.query(`${BASE_SELECT} WHERE dh.ma_van_don = ?`, [ma_van_don]);

  if (!rows.length) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
  }

  // Lấy lịch sử quét kèm GPS bưu cục
  const [history] = await pool.query(
    `SELECT lsq.*, nv.ho_ten AS nv_ho_ten, vt.ten_vai_tro,
            bc.ten_buu_cuc, bc.dia_chi AS bc_dia_chi,
            bc.lat AS bc_lat, bc.lng AS bc_lng
     FROM lich_su_quet lsq
     JOIN nhan_vien nv ON lsq.nhan_vien_id = nv.nv_id
     JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id
     LEFT JOIN buu_cuc bc ON lsq.buu_cuc_id = bc.buu_cuc_id
     WHERE lsq.don_hang_id = ?
     ORDER BY lsq.thoi_gian_quet ASC`,
    [rows[0].don_hang_id]
  );

  res.json({ success: true, data: { ...rows[0], lich_su_quet: history } });
});

// POST /api/don-hang
const createDonHang = asyncHandler(async (req, res) => {
  const {
    kh_gui_id, kh_nhan_id,
    ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan, xa_nhan_id,
    loai_hang_id, dich_vu_id,
    trong_luong_thuc, trong_luong_quy_doi,
    cuoc_phi, cod_tien_thu, ghi_chu,
    buu_cuc_dich_id,
  } = req.body;

  // Validate bắt buộc
  if (!ten_nguoi_nhan || !sdt_nguoi_nhan || !dia_chi_nhan || !buu_cuc_dich_id || !loai_hang_id || !dich_vu_id) {
    return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' });
  }

  // Lấy thông tin bưu cục đích + mã tỉnh để build mã vận đơn
  const [[bc]] = await pool.query(
    `SELECT bc.ma_buu_cuc, bc.xa_id, tt.ma_tinh
     FROM buu_cuc bc
     JOIN xa_phuong xa ON bc.xa_id = xa.xa_id
     JOIN tinh_thanh tt ON xa.tinh_id = tt.tinh_id
     WHERE bc.buu_cuc_id = ?`,
    [buu_cuc_dich_id]
  );
  if (!bc) return res.status(400).json({ success: false, message: 'Bưu cục đích không tồn tại' });

  // ma_buu_cuc: 7 chữ số = 5 số mã xã + 2 số mã kho
  const maXaDich  = bc.ma_buu_cuc.slice(0, 5);  // 5 số đầu = mã xã
  const maKhoDich = bc.ma_buu_cuc.slice(-2);    // 2 số cuối = mã kho

  const { maVanDon, seqNum, segRandom } = await generateMaVanDon(maXaDich, maKhoDich, bc.ma_tinh);

  // ─── TỰ ĐỘNG GEOCODE NẾU CÓ ĐỊA CHỈ ───
  let dia_chi_nhan_chuan = dia_chi_nhan;
  let gps_lat_nhan = null;
  let gps_lng_nhan = null;

  if (dia_chi_nhan && dia_chi_nhan.trim()) {
    const geocodeResult = await vietmapService.geocodeAddress(dia_chi_nhan.trim());
    if (geocodeResult.success) {
      dia_chi_nhan_chuan = geocodeResult.data.standardizedAddress || dia_chi_nhan;
      gps_lat_nhan = geocodeResult.data.coordinates.lat;
      gps_lng_nhan = geocodeResult.data.coordinates.lng;
    }
    // Nếu geocode thất bại, vẫn tiếp tục tạo đơn (không bắt buộc)
  }

  await pool.query(
    `INSERT INTO don_hang
       (ma_van_don, seg_random, seq_num, ma_xa_dich, ma_kho_dich, buu_cuc_dich_id,
        kh_gui_id, kh_nhan_id, ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan, xa_nhan_id,
        loai_hang_id, dich_vu_id, trong_luong_thuc, trong_luong_quy_doi,
        cuoc_phi, cod_tien_thu, ghi_chu, gps_lat, gps_lng, trang_thai)
     VALUES (?,?,?,?,?,?, ?,?,?,?,?,?, ?,?,?,?,?,?,?, ?,?, 'CHO_LAY')`,
    [
      maVanDon, segRandom, seqNum, maXaDich, maKhoDich, buu_cuc_dich_id,
      kh_gui_id || null, kh_nhan_id || null,
      ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan_chuan, xa_nhan_id || null,
      loai_hang_id, dich_vu_id,
      trong_luong_thuc || null, trong_luong_quy_doi || null,
      cuoc_phi || 0, cod_tien_thu || 0, ghi_chu || null,
      gps_lat_nhan, gps_lng_nhan,
    ]
  );

  res.status(201).json({
    success: true,
    message: 'Tạo đơn hàng thành công',
    data: { 
      ma_van_don: maVanDon, 
      seq_num: seqNum,
      dia_chi_nhan: dia_chi_nhan_chuan,
      coordinates: gps_lat_nhan && gps_lng_nhan ? { lat: gps_lat_nhan, lng: gps_lng_nhan } : null,
    },
  });
});

// PUT /api/don-hang/:ma_van_don
const updateDonHang = asyncHandler(async (req, res) => {
  const { ma_van_don } = req.params;
  const { ghi_chu, cuoc_phi, cod_tien_thu } = req.body;

  const [[dh]] = await pool.query(
    'SELECT don_hang_id, trang_thai FROM don_hang WHERE ma_van_don = ?', [ma_van_don]
  );
  if (!dh) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });

  // Chỉ ADMIN mới sửa được đơn đang xử lý
  if (!['CHO_LAY'].includes(dh.trang_thai) && req.user.ma_vai_tro !== 'ADMIN') {
    return res.status(400).json({ success: false, message: 'Chỉ được sửa đơn đang ở trạng thái CHO_LAY' });
  }

  await pool.query(
    `UPDATE don_hang SET
       ghi_chu      = COALESCE(?, ghi_chu),
       cuoc_phi     = COALESCE(?, cuoc_phi),
       cod_tien_thu = COALESCE(?, cod_tien_thu)
     WHERE ma_van_don = ?`,
    [ghi_chu, cuoc_phi, cod_tien_thu, ma_van_don]
  );

  res.json({ success: true, message: 'Cập nhật đơn hàng thành công' });
});

// POST /api/don-hang/track - Tra cứu đơn hàng (công khai, không cần đăng nhập)
const trackDonHang = asyncHandler(async (req, res) => {
  const { ma_van_don, sdt_nguoi_nhan } = req.body;

  if (!ma_van_don) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập mã vận đơn' });
  }

  const [rows] = await pool.query(`${BASE_SELECT} WHERE dh.ma_van_don = ?`, [ma_van_don]);

  if (!rows.length) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
  }

  const shipment = rows[0];

  // Nếu có nhập số điện thoại, kiểm tra xem có khớp không
  if (sdt_nguoi_nhan && shipment.sdt_nguoi_nhan !== sdt_nguoi_nhan) {
    return res.status(403).json({ success: false, message: 'Số điện thoại không khớp' });
  }

  // Lấy lịch sử quét kèm GPS bưu cục
  const [history] = await pool.query(
    `SELECT lsq.*, nv.ho_ten AS nv_ho_ten, vt.ten_vai_tro,
            bc.ten_buu_cuc, bc.dia_chi AS bc_dia_chi,
            bc.lat AS bc_lat, bc.lng AS bc_lng
     FROM lich_su_quet lsq
     JOIN nhan_vien nv ON lsq.nhan_vien_id = nv.nv_id
     JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id
     LEFT JOIN buu_cuc bc ON lsq.buu_cuc_id = bc.buu_cuc_id
     WHERE lsq.don_hang_id = ?
     ORDER BY lsq.thoi_gian_quet ASC`,
    [shipment.don_hang_id]
  );

  res.json({ success: true, data: { ...shipment, lich_su_quet: history } });
});

// POST /api/don-hang/customer - Tạo đơn hàng cho khách hàng đã đăng nhập
const createDonHangCustomer = asyncHandler(async (req, res) => {
  const {
    ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan, xa_nhan_id,
    loai_hang_id, dich_vu_id,
    trong_luong_thuc, trong_luong_quy_doi,
    cuoc_phi, cod_tien_thu, ghi_chu,
    buu_cuc_dich_id,
  } = req.body;

  // Validate bắt buộc
  if (!ten_nguoi_nhan || !sdt_nguoi_nhan || !dia_chi_nhan || !buu_cuc_dich_id || !loai_hang_id || !dich_vu_id) {
    return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' });
  }

  // Kiểm tra user phải là KHACH_HANG
  if (req.user.ma_vai_tro !== 'KHACH_HANG') {
    return res.status(403).json({ success: false, message: 'Chỉ khách hàng mới có thể tạo đơn hàng qua API này' });
  }

  // Lấy thông tin bưu cục đích + mã tỉnh để build mã vận đơn
  const [[bc]] = await pool.query(
    `SELECT bc.ma_buu_cuc, bc.xa_id, tt.ma_tinh
     FROM buu_cuc bc
     JOIN xa_phuong xa ON bc.xa_id = xa.xa_id
     JOIN tinh_thanh tt ON xa.tinh_id = tt.tinh_id
     WHERE bc.buu_cuc_id = ?`,
    [buu_cuc_dich_id]
  );
  if (!bc) return res.status(400).json({ success: false, message: 'Bưu cục đích không tồn tại' });

  // ma_buu_cuc: 7 chữ số = 5 số mã xã + 2 số mã kho
  const maXaDich  = bc.ma_buu_cuc.slice(0, 5);  // 5 số đầu = mã xã
  const maKhoDich = bc.ma_buu_cuc.slice(-2);    // 2 số cuối = mã kho

  const { maVanDon, seqNum, segRandom } = await generateMaVanDon(maXaDich, maKhoDich, bc.ma_tinh);

  await pool.query(
    `INSERT INTO don_hang
       (ma_van_don, seg_random, seq_num, ma_xa_dich, ma_kho_dich, buu_cuc_dich_id,
        kh_gui_id, kh_nhan_id, ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan, xa_nhan_id,
        loai_hang_id, dich_vu_id, trong_luong_thuc, trong_luong_quy_doi,
        cuoc_phi, cod_tien_thu, ghi_chu, trang_thai)
     VALUES (?,?,?,?,?,?, ?,?,?,?,?,?, ?,?,?,?,?,?,?, 'CHO_LAY')`,
    [
      maVanDon, segRandom, seqNum, maXaDich, maKhoDich, buu_cuc_dich_id,
      req.user.khach_hang_id, null,
      ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan, xa_nhan_id || null,
      loai_hang_id, dich_vu_id,
      trong_luong_thuc || 1, trong_luong_quy_doi || null,
      cuoc_phi || 0, cod_tien_thu || 0, ghi_chu || null,
    ]
  );

  res.status(201).json({
    success: true,
    message: 'Tạo đơn hàng thành công',
    data: { ma_van_don: maVanDon, seq_num: seqNum },
  });
});

module.exports = { getDonHangList, getDonHangByMa, createDonHang, updateDonHang, trackDonHang, createDonHangCustomer };
