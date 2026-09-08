const { pool } = require('../config/database');
const { asyncHandler, generateMaVanDon, parseMaVanDon, getPagination, paginatedResponse } = require('../utils/helpers');
const vietmapService = require('../services/vietmap.service');

// ─── Base query JOIN đầy đủ ───────────────────────────────
const BASE_SELECT = `
  SELECT
    dh.don_hang_id, dh.ma_van_don,
    dh.buu_cuc_dich_id, dh.kh_gui_id,
    dh_ctg.ten_nguoi_gui, dh_ctg.sdt_nguoi_gui, dh_ctg.dia_chi_gui, dh_ctg.xa_gui_id,
    dh_ctn.ten_nguoi_nhan, dh_ctn.sdt_nguoi_nhan,
    dh_ctn.dia_chi_nhan, dh_ctn.xa_nhan_id,
    dh.trong_luong_thuc, dh.trong_luong_quy_doi,
    dh.cuoc_phi, dh.cod_tien_thu, dh.ghi_chu,
    dh.trang_thai, dh.thoi_gian_tao, dh.thoi_gian_cap_nhat,
    dh.hinh_anh_dong_goi, dh.video_dong_goi, dh.thoi_gian_dong_goi,
    dh_ctc.gia_tri_hang_hoa, dh_ctc.co_bao_hiem, dh_ctc.co_vung_sau, dh_ctc.co_ngoai_gio,
    dh_ctc.phi_thu_ho, dh_ctc.phi_bao_hiem, dh_ctc.phi_vung_sau, dh_ctc.phi_giao_ngoai_gio, dh_ctc.tong_cuoc_phi,
    -- Người gửi
    kh_gui.kh_id AS gui_kh_id, kh_gui.ma_kh AS gui_ma_kh,
    kh_gui.ho_ten AS gui_ho_ten, kh_gui.so_dien_thoai AS gui_sdt,
    -- Người nhận (KH đã đăng ký)
    kh_nhan.ho_ten AS nhan_ho_ten_kh,
    -- Bưu cục đích (GPS từ bảng dia_chi)
    bc.buu_cuc_id AS bc_id, bc.ma_buu_cuc, bc.ten_buu_cuc, bc.loai_buu_cuc,
    dc_bc.lat AS bc_dest_lat,
    dc_bc.lng AS bc_dest_lng,
    dc_bc.dia_chi_chi_tiet AS bc_dest_dia_chi,
    -- Nhân viên điều phối
    dh.nv_lay_id, nv_lay.ho_ten AS nv_lay_ten, nv_lay.so_dien_thoai AS nv_lay_sdt,
    dh.nv_giao_id, nv_giao.ho_ten AS nv_giao_ten, nv_giao.so_dien_thoai AS nv_giao_sdt,
    -- Xã đích
    xa.ma_xa, xa.ten_xa, xa.cap AS xa_cap,
    -- Tỉnh đích
    tt.ma_tinh, tt.ten_tinh,
    -- Xã giao hàng
    xa_nhan.ma_xa AS xa_nhan_ma, xa_nhan.ten_xa AS xa_nhan_ten,
    -- Loại hàng
    lh.ma_loai, lh.ten_loai,
    -- Dịch vụ
    dv.ma_dich_vu, dv.ten_dich_vu
  FROM don_hang dh
  LEFT JOIN don_hang_chi_tiet_nhan dh_ctn ON dh.don_hang_id = dh_ctn.don_hang_id
  LEFT JOIN don_hang_chi_tiet_gui  dh_ctg ON dh.don_hang_id = dh_ctg.don_hang_id
  LEFT JOIN don_hang_chi_tiet_cuoc dh_ctc ON dh.don_hang_id = dh_ctc.don_hang_id
  LEFT JOIN khach_hang        kh_gui  ON dh.kh_gui_id        = kh_gui.kh_id
  LEFT JOIN nhan_vien         nv_lay  ON dh.nv_lay_id        = nv_lay.nv_id
  LEFT JOIN nhan_vien         nv_giao ON dh.nv_giao_id       = nv_giao.nv_id
  LEFT JOIN buu_cuc           bc      ON dh.buu_cuc_dich_id  = bc.buu_cuc_id
  LEFT JOIN dia_chi           dc_bc   ON bc.dia_chi_id        = dc_bc.id_diachi
  LEFT JOIN xa_phuong         xa      ON dc_bc.xa_id          = xa.xa_id
  LEFT JOIN tinh_thanh        tt      ON xa.tinh_id           = tt.tinh_id
  LEFT JOIN xa_phuong         xa_nhan ON dh_ctn.xa_nhan_id    = xa_nhan.xa_id
  LEFT JOIN loai_hang_hoa     lh      ON dh.loai_hang_id      = lh.loai_hang_id
  LEFT JOIN dich_vu_van_chuyen dv     ON dh.dich_vu_id        = dv.dich_vu_id
  LEFT JOIN khach_hang        kh_nhan ON dh_ctn.sdt_nguoi_nhan = kh_nhan.so_dien_thoai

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
    // Shipper thấy đơn mình được phân công (lấy hoặc giao) hoặc đã quét
    return { where: '(dh.nv_lay_id = ? OR dh.nv_giao_id = ?)', params: [user.nhan_vien_id, user.nhan_vien_id] };
  }
  if (user.ma_vai_tro === 'KHACH_HANG') {
    // KH chỉ thấy đơn của mình
    return { where: 'dh.kh_gui_id = ?', params: [user.khach_hang_id] };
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
    conditions.push('(dh.ma_van_don LIKE ? OR dh_ctn.ten_nguoi_nhan LIKE ? OR dh_ctn.sdt_nguoi_nhan LIKE ?)');
    const kw = `%${keyword}%`;
    params.push(kw, kw, kw);
  }

  const WHERE = 'WHERE ' + conditions.join(' AND ');

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM don_hang dh
     LEFT JOIN don_hang_chi_tiet_nhan dh_ctn ON dh.don_hang_id = dh_ctn.don_hang_id
     LEFT JOIN don_hang_chi_tiet_gui dh_ctg ON dh.don_hang_id = dh_ctg.don_hang_id
     LEFT JOIN buu_cuc bc ON dh.buu_cuc_dich_id = bc.buu_cuc_id
     LEFT JOIN dia_chi dc_bc ON bc.dia_chi_id = dc_bc.id_diachi
     LEFT JOIN xa_phuong xa ON dc_bc.xa_id = xa.xa_id
     LEFT JOIN tinh_thanh tt ON xa.tinh_id = tt.tinh_id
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

  // Lấy lịch sử quét kèm GPS bưu cục (ưu tiên từ bảng dia_chi)
  const [history] = await pool.query(
    `SELECT lsq.*, 
            COALESCE(nv.ho_ten, kh.ho_ten) AS nv_ho_ten, 
            COALESCE(vt.ten_vai_tro, 'Khách hàng') AS ten_vai_tro,
            bc.ten_buu_cuc,
            dc.dia_chi_chi_tiet AS bc_dia_chi,
            dc.lat AS bc_lat,
            dc.lng AS bc_lng
     FROM lich_su_quet lsq
     LEFT JOIN nhan_vien nv ON lsq.nhan_vien_id = nv.nv_id
     LEFT JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id
     LEFT JOIN khach_hang kh ON lsq.khach_hang_id = kh.kh_id
     LEFT JOIN buu_cuc bc ON lsq.buu_cuc_id = bc.buu_cuc_id
     LEFT JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi
     WHERE lsq.don_hang_id = ?
     ORDER BY lsq.thoi_gian_quet ASC`,
    [rows[0].don_hang_id]
  );

  res.json({ success: true, data: { ...rows[0], lich_su_quet: history } });
});

// POST /api/don-hang
const createDonHang = asyncHandler(async (req, res) => {
  const {
    kh_gui_id,
    ten_nguoi_gui, sdt_nguoi_gui, dia_chi_gui, xa_gui_id,
    ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan, xa_nhan_id,
    loai_hang_id, dich_vu_id,
    trong_luong_thuc, trong_luong_quy_doi,
    cuoc_phi, cod_tien_thu, ghi_chu,
    buu_cuc_dich_id,
    gia_tri_hang_hoa, co_bao_hiem, co_vung_sau, co_ngoai_gio,
    phi_thu_ho, phi_bao_hiem, phi_vung_sau, phi_giao_ngoai_gio, tong_cuoc_phi
  } = req.body;

  // Validate bắt buộc
  if (!ten_nguoi_nhan || !sdt_nguoi_nhan || !dia_chi_nhan || !buu_cuc_dich_id || !loai_hang_id || !dich_vu_id) {
    return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' });
  }

  // Lấy thông tin bưu cục đích + mã tỉnh để build mã vận đơn
  const [[bc]] = await pool.query(
    `SELECT bc.ma_buu_cuc, dc.xa_id, tt.ma_tinh FROM buu_cuc bc LEFT JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi JOIN xa_phuong xa ON dc.xa_id = xa.xa_id JOIN tinh_thanh tt ON xa.tinh_id = tt.tinh_id WHERE bc.buu_cuc_id = ?`,
    [buu_cuc_dich_id]
  );
  if (!bc) return res.status(400).json({ success: false, message: 'Bưu cục đích không tồn tại' });

  // ma_buu_cuc: 7 chữ số = 5 số mã xã + 2 số mã kho
  const maXaDich  = bc.ma_buu_cuc.slice(0, 5);  // 5 số đầu = mã xã
  const maKhoDich = bc.ma_buu_cuc.slice(-2);    // 2 số cuối = mã kho

  const { maVanDon } = generateMaVanDon(maXaDich, maKhoDich, bc.ma_tinh);

  // ─── GEOCORD ĐỊA CHỈ NHẬN ───
  let dia_chi_nhan_chuan = dia_chi_nhan;

  if (dia_chi_nhan && dia_chi_nhan.trim()) {
    const geocodeResult = await vietmapService.geocodeAddress(dia_chi_nhan.trim());
    if (geocodeResult.success) {
      dia_chi_nhan_chuan = geocodeResult.data.standardizedAddress || dia_chi_nhan;
    }
  }

  const nhanXaId = xa_nhan_id || null;

  // Lấy snapshot người gửi
  let finalTenNguoiGui = ten_nguoi_gui || '';
  let finalSdtNguoiGui = sdt_nguoi_gui || '';
  let finalDiaChiGui = dia_chi_gui || '';
  let finalXaGuiId = xa_gui_id || null;
  
  if (kh_gui_id && (!finalTenNguoiGui || !finalSdtNguoiGui)) {
    const [[kh]] = await pool.query('SELECT ho_ten, so_dien_thoai, dia_chi, xa_id FROM khach_hang WHERE kh_id = ?', [kh_gui_id]);
    if (kh) {
      finalTenNguoiGui = finalTenNguoiGui || kh.ho_ten;
      finalSdtNguoiGui = finalSdtNguoiGui || kh.so_dien_thoai;
      finalDiaChiGui = finalDiaChiGui || kh.dia_chi;
      finalXaGuiId = finalXaGuiId || kh.xa_id;
    }
  }

  // Tự động điều phối shipper lấy theo khoảng cách GPS
  let shipperLay = null;
  if (finalDiaChiGui && finalDiaChiGui.trim()) {
    const geocodeGui = await vietmapService.geocodeAddress(finalDiaChiGui.trim());
    if (geocodeGui.success && geocodeGui.data.coordinates) {
      const { lat, lng } = geocodeGui.data.coordinates;
      const [[nearestBc]] = await pool.query(
        `SELECT bc.buu_cuc_id, 
           (6371 * acos(cos(radians(?)) * cos(radians(dc.lat)) * cos(radians(dc.lng) - radians(?)) + sin(radians(?)) * sin(radians(dc.lat)))) AS distance
         FROM buu_cuc bc 
         JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi 
         WHERE dc.lat IS NOT NULL 
         ORDER BY distance ASC LIMIT 1`,
        [lat, lng, lat]
      );
      if (nearestBc) {
        const [[shipperNearest]] = await pool.query(
          `SELECT nv.nv_id FROM nhan_vien nv JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id WHERE vt.ma_vai_tro = 'SHIPPER' AND nv.buu_cuc_id = ? AND nv.trang_thai = 1 ORDER BY RAND() LIMIT 1`,
          [nearestBc.buu_cuc_id]
        );
        shipperLay = shipperNearest;
      }
    }
  }
  // Nếu không tìm được shipper theo GPS, fallback lấy ngẫu nhiên
  if (!shipperLay) {
    const [[randomShipperLay]] = await pool.query(
      `SELECT nv.nv_id FROM nhan_vien nv JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id WHERE vt.ma_vai_tro = 'SHIPPER' AND nv.trang_thai = 1 ORDER BY RAND() LIMIT 1`
    );
    shipperLay = randomShipperLay;
  }
  
  // 2. Shipper giao: ngẫu nhiên 1 shipper thuộc bưu cục đích
  const [[shipperGiao]] = await pool.query(
    `SELECT nv.nv_id FROM nhan_vien nv JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id WHERE vt.ma_vai_tro = 'SHIPPER' AND nv.buu_cuc_id = ? AND nv.trang_thai = 1 ORDER BY RAND() LIMIT 1`,
    [buu_cuc_dich_id]
  );

  const [dhResult] = await pool.query(
    `INSERT INTO don_hang
       (ma_van_don, buu_cuc_dich_id,
        kh_gui_id, nv_lay_id, nv_giao_id,
        loai_hang_id, dich_vu_id, trong_luong_thuc, trong_luong_quy_doi,
        cuoc_phi, cod_tien_thu, ghi_chu, trang_thai)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CHO_LAY')`,
    [
      maVanDon, buu_cuc_dich_id,
      kh_gui_id || null, shipperLay ? shipperLay.nv_id : null, shipperGiao ? shipperGiao.nv_id : null,
      loai_hang_id, dich_vu_id,
      trong_luong_thuc || null, trong_luong_quy_doi || null,
      cuoc_phi || 0, cod_tien_thu || 0, ghi_chu || null
    ]
  );

  await pool.query(
    `INSERT INTO don_hang_chi_tiet_cuoc
       (don_hang_id, gia_tri_hang_hoa, co_bao_hiem, co_vung_sau, co_ngoai_gio,
        phi_thu_ho, phi_bao_hiem, phi_vung_sau, phi_giao_ngoai_gio, tong_cuoc_phi)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      dhResult.insertId,
      gia_tri_hang_hoa || 0, co_bao_hiem ? 1 : 0, co_vung_sau ? 1 : 0, co_ngoai_gio ? 1 : 0,
      phi_thu_ho || 0, phi_bao_hiem || 0, phi_vung_sau || 0, phi_giao_ngoai_gio || 0, tong_cuoc_phi || 0
    ]
  );

  await pool.query(
    `INSERT INTO don_hang_chi_tiet_nhan
       (don_hang_id, ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan, xa_nhan_id)
     VALUES (?, ?, ?, ?, ?)`,
    [dhResult.insertId, ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan_chuan || '', nhanXaId]
  );

  await pool.query(
    `INSERT INTO don_hang_chi_tiet_gui
       (don_hang_id, ten_nguoi_gui, sdt_nguoi_gui, dia_chi_gui, xa_gui_id)
     VALUES (?, ?, ?, ?, ?)`,
    [dhResult.insertId, finalTenNguoiGui, finalSdtNguoiGui, finalDiaChiGui, finalXaGuiId]
  );

  res.status(201).json({
    success: true,
    message: 'Tạo đơn hàng thành công',
    data: { 
      ma_van_don: maVanDon,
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

  // Lấy lịch sử quét kèm GPS bưu cục (ưu tiên từ bảng dia_chi)
  const [history] = await pool.query(
    `SELECT lsq.*, 
            COALESCE(nv.ho_ten, kh.ho_ten) AS nv_ho_ten, 
            COALESCE(vt.ten_vai_tro, 'Khách hàng') AS ten_vai_tro,
            bc.ten_buu_cuc,
            dc.dia_chi_chi_tiet AS bc_dia_chi,
            dc.lat AS bc_lat,
            dc.lng AS bc_lng
     FROM lich_su_quet lsq
     LEFT JOIN nhan_vien nv ON lsq.nhan_vien_id = nv.nv_id
     LEFT JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id
     LEFT JOIN khach_hang kh ON lsq.khach_hang_id = kh.kh_id
     LEFT JOIN buu_cuc bc ON lsq.buu_cuc_id = bc.buu_cuc_id
     LEFT JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi
     WHERE lsq.don_hang_id = ?
     ORDER BY lsq.thoi_gian_quet ASC`,
    [shipment.don_hang_id]
  );

  res.json({ success: true, data: { ...shipment, lich_su_quet: history } });
});

// POST /api/don-hang/customer - Tạo đơn hàng cho khách hàng đã đăng nhập
const createDonHangCustomer = asyncHandler(async (req, res) => {
  const {
    ten_nguoi_gui, sdt_nguoi_gui, dia_chi_gui, xa_gui_id,
    ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan, xa_nhan_id,
    loai_hang_id, dich_vu_id,
    trong_luong_thuc, trong_luong_quy_doi,
    cuoc_phi, cod_tien_thu, ghi_chu,
    buu_cuc_dich_id,
    gia_tri_hang_hoa, co_bao_hiem, co_vung_sau, co_ngoai_gio,
    phi_thu_ho, phi_bao_hiem, phi_vung_sau, phi_giao_ngoai_gio, tong_cuoc_phi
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
    `SELECT bc.ma_buu_cuc, dc.xa_id, tt.ma_tinh FROM buu_cuc bc LEFT JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi JOIN xa_phuong xa ON dc.xa_id = xa.xa_id JOIN tinh_thanh tt ON xa.tinh_id = tt.tinh_id WHERE bc.buu_cuc_id = ?`,
    [buu_cuc_dich_id]
  );
  if (!bc) return res.status(400).json({ success: false, message: 'Bưu cục đích không tồn tại' });

  // ma_buu_cuc: 7 chữ số = 5 số mã xã + 2 số mã kho
  const maXaDich  = bc.ma_buu_cuc.slice(0, 5);  // 5 số đầu = mã xã
  const maKhoDich = bc.ma_buu_cuc.slice(-2);    // 2 số cuối = mã kho

  const { maVanDon } = generateMaVanDon(maXaDich, maKhoDich, bc.ma_tinh);

  const nhanXaId = xa_nhan_id || null;

  const finalTenNguoiGui = ten_nguoi_gui || req.user.ho_ten || '';
  const finalSdtNguoiGui = sdt_nguoi_gui || req.user.so_dien_thoai || '';

  // Tự động điều phối shipper lấy theo khoảng cách GPS
  let shipperLay = null;
  const dia_chi_gui_cho_geocode = dia_chi_gui || req.user.dia_chi || '';
  if (dia_chi_gui_cho_geocode && dia_chi_gui_cho_geocode.trim()) {
    const geocodeGui = await vietmapService.geocodeAddress(dia_chi_gui_cho_geocode.trim());
    if (geocodeGui.success && geocodeGui.data.coordinates) {
      const { lat, lng } = geocodeGui.data.coordinates;
      const [[nearestBc]] = await pool.query(
        `SELECT bc.buu_cuc_id, 
           (6371 * acos(cos(radians(?)) * cos(radians(dc.lat)) * cos(radians(dc.lng) - radians(?)) + sin(radians(?)) * sin(radians(dc.lat)))) AS distance
         FROM buu_cuc bc 
         JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi 
         WHERE dc.lat IS NOT NULL 
         ORDER BY distance ASC LIMIT 1`,
        [lat, lng, lat]
      );
      if (nearestBc) {
        const [[shipperNearest]] = await pool.query(
          `SELECT nv.nv_id FROM nhan_vien nv JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id WHERE vt.ma_vai_tro = 'SHIPPER' AND nv.buu_cuc_id = ? AND nv.trang_thai = 1 ORDER BY RAND() LIMIT 1`,
          [nearestBc.buu_cuc_id]
        );
        shipperLay = shipperNearest;
      }
    }
  }
  // Nếu không tìm được shipper theo GPS, fallback lấy ngẫu nhiên
  if (!shipperLay) {
    const [[randomShipperLay]] = await pool.query(
      `SELECT nv.nv_id FROM nhan_vien nv JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id WHERE vt.ma_vai_tro = 'SHIPPER' AND nv.trang_thai = 1 ORDER BY RAND() LIMIT 1`
    );
    shipperLay = randomShipperLay;
  }
  
  // 2. Shipper giao: ngẫu nhiên 1 shipper thuộc bưu cục đích
  const [[shipperGiao]] = await pool.query(
    `SELECT nv.nv_id FROM nhan_vien nv JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id WHERE vt.ma_vai_tro = 'SHIPPER' AND nv.buu_cuc_id = ? AND nv.trang_thai = 1 ORDER BY RAND() LIMIT 1`,
    [buu_cuc_dich_id]
  );

  const [dhResult] = await pool.query(
    `INSERT INTO don_hang
       (ma_van_don, buu_cuc_dich_id,
        kh_gui_id, nv_lay_id, nv_giao_id,
        loai_hang_id, dich_vu_id, trong_luong_thuc, trong_luong_quy_doi,
        cuoc_phi, cod_tien_thu, ghi_chu, trang_thai)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CHO_LAY')`,
    [
      maVanDon, buu_cuc_dich_id,
      req.user.khach_hang_id, shipperLay ? shipperLay.nv_id : null, shipperGiao ? shipperGiao.nv_id : null,
      loai_hang_id, dich_vu_id,
      trong_luong_thuc || 1, trong_luong_quy_doi || null,
      cuoc_phi || 0, cod_tien_thu || 0, ghi_chu || null
    ]
  );

  await pool.query(
    `INSERT INTO don_hang_chi_tiet_cuoc
       (don_hang_id, gia_tri_hang_hoa, co_bao_hiem, co_vung_sau, co_ngoai_gio,
        phi_thu_ho, phi_bao_hiem, phi_vung_sau, phi_giao_ngoai_gio, tong_cuoc_phi)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      dhResult.insertId,
      gia_tri_hang_hoa || 0, co_bao_hiem ? 1 : 0, co_vung_sau ? 1 : 0, co_ngoai_gio ? 1 : 0,
      phi_thu_ho || 0, phi_bao_hiem || 0, phi_vung_sau || 0, phi_giao_ngoai_gio || 0, tong_cuoc_phi || 0
    ]
  );

  await pool.query(
    `INSERT INTO don_hang_chi_tiet_nhan
       (don_hang_id, ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan, xa_nhan_id)
     VALUES (?, ?, ?, ?, ?)`,
    [dhResult.insertId, ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan || '', nhanXaId]
  );

  await pool.query(
    `INSERT INTO don_hang_chi_tiet_gui
       (don_hang_id, ten_nguoi_gui, sdt_nguoi_gui, dia_chi_gui, xa_gui_id)
     VALUES (?, ?, ?, ?, ?)`,
    [dhResult.insertId, finalTenNguoiGui, finalSdtNguoiGui, dia_chi_gui || '', xa_gui_id || null]
  );

  res.status(201).json({
    success: true,
    message: 'Tạo đơn hàng thành công',
    data: { ma_van_don: maVanDon },
  });
});

// PUT /api/don-hang/:ma_van_don/dieu-phoi
const dieuPhoiDonHang = asyncHandler(async (req, res) => {
  const { ma_van_don } = req.params;
  const { nv_lay_id, nv_giao_id } = req.body;

  // Kiểm tra quyền: ADMIN, QUAN_LY mới được điều phối
  if (!['ADMIN', 'QUAN_LY'].includes(req.user.ma_vai_tro)) {
    return res.status(403).json({ success: false, message: 'Bạn không có quyền điều phối đơn hàng' });
  }

  const [[dh]] = await pool.query(
    'SELECT don_hang_id FROM don_hang WHERE ma_van_don = ?', [ma_van_don]
  );
  if (!dh) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });

  // Update don_hang
  const updates = [];
  const params = [];
  if (nv_lay_id !== undefined) {
    updates.push('nv_lay_id = ?');
    params.push(nv_lay_id || null);
  }
  if (nv_giao_id !== undefined) {
    updates.push('nv_giao_id = ?');
    params.push(nv_giao_id || null);
  }

  if (updates.length > 0) {
    params.push(ma_van_don);
    await pool.query(
      `UPDATE don_hang SET ${updates.join(', ')} WHERE ma_van_don = ?`,
      params
    );
  }

  res.json({ success: true, message: 'Điều phối nhân viên thành công' });
});

// POST /api/don-hang/auto-dieu-phoi
const autoDieuPhoiTatCa = asyncHandler(async (req, res) => {
  // Chỉ ADMIN, QUAN_LY mới được tự động điều phối hàng loạt
  if (!['ADMIN', 'QUAN_LY'].includes(req.user.ma_vai_tro)) {
    return res.status(403).json({ success: false, message: 'Bạn không có quyền thực hiện thao tác này' });
  }

  // Lấy các đơn hàng chưa có shipper lấy hoặc chưa có shipper giao
  const [unassignedOrders] = await pool.query(`
    SELECT dh.don_hang_id, dh.ma_van_don, dh.buu_cuc_dich_id, dh.nv_lay_id, dh.nv_giao_id,
           dh_ctg.dia_chi_gui
    FROM don_hang dh
    LEFT JOIN don_hang_chi_tiet_gui dh_ctg ON dh.don_hang_id = dh_ctg.don_hang_id
    WHERE dh.trang_thai IN ('CHO_LAY', 'DANG_LAY', 'DA_LAY', 'TAI_KHO') 
      AND (dh.nv_lay_id IS NULL OR dh.nv_giao_id IS NULL)
  `);

  if (!unassignedOrders.length) {
    return res.json({ success: true, message: 'Tất cả đơn hàng đều đã được điều phối shipper', updatedCount: 0 });
  }

  let updatedCount = 0;

  for (const dh of unassignedOrders) {
    let updateNvLayId = null;
    let updateNvGiaoId = null;

    if (!dh.nv_lay_id) {
      // Tự động tìm shipper lấy qua GPS hoặc fallback ngẫu nhiên
      let shipperLay = null;
      if (dh.dia_chi_gui && dh.dia_chi_gui.trim()) {
        const geocodeGui = await vietmapService.geocodeAddress(dh.dia_chi_gui.trim());
        if (geocodeGui.success && geocodeGui.data.coordinates) {
          const { lat, lng } = geocodeGui.data.coordinates;
          const [[nearestBc]] = await pool.query(
            `SELECT bc.buu_cuc_id, 
               (6371 * acos(cos(radians(?)) * cos(radians(dc.lat)) * cos(radians(dc.lng) - radians(?)) + sin(radians(?)) * sin(radians(dc.lat)))) AS distance
             FROM buu_cuc bc 
             JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi 
             WHERE dc.lat IS NOT NULL 
             ORDER BY distance ASC LIMIT 1`,
            [lat, lng, lat]
          );
          if (nearestBc) {
            const [[shipperNearest]] = await pool.query(
              `SELECT nv.nv_id FROM nhan_vien nv JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id WHERE vt.ma_vai_tro = 'SHIPPER' AND nv.buu_cuc_id = ? AND nv.trang_thai = 1 ORDER BY RAND() LIMIT 1`,
              [nearestBc.buu_cuc_id]
            );
            shipperLay = shipperNearest;
          }
        }
      }
      if (!shipperLay) {
        const [[randomShipperLay]] = await pool.query(
          `SELECT nv.nv_id FROM nhan_vien nv JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id WHERE vt.ma_vai_tro = 'SHIPPER' AND nv.trang_thai = 1 ORDER BY RAND() LIMIT 1`
        );
        shipperLay = randomShipperLay;
      }
      if (shipperLay) updateNvLayId = shipperLay.nv_id;
    }

    if (!dh.nv_giao_id && dh.buu_cuc_dich_id) {
      const [[shipperGiao]] = await pool.query(
        `SELECT nv.nv_id FROM nhan_vien nv JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id WHERE vt.ma_vai_tro = 'SHIPPER' AND nv.buu_cuc_id = ? AND nv.trang_thai = 1 ORDER BY RAND() LIMIT 1`,
        [dh.buu_cuc_dich_id]
      );
      if (shipperGiao) updateNvGiaoId = shipperGiao.nv_id;
    }

    // Update nếu có thay đổi
    if (updateNvLayId || updateNvGiaoId) {
      const updates = [];
      const params = [];
      if (updateNvLayId) { updates.push('nv_lay_id = ?'); params.push(updateNvLayId); }
      if (updateNvGiaoId) { updates.push('nv_giao_id = ?'); params.push(updateNvGiaoId); }
      params.push(dh.don_hang_id);

      await pool.query(
        `UPDATE don_hang SET ${updates.join(', ')} WHERE don_hang_id = ?`,
        params
      );
      updatedCount++;
    }
  }

  res.json({ 
    success: true, 
    message: `Đã tự động điều phối thành công ${updatedCount} đơn hàng.`,
    updatedCount 
  });
});

module.exports = { getDonHangList, getDonHangByMa, createDonHang, updateDonHang, trackDonHang, createDonHangCustomer, dieuPhoiDonHang, autoDieuPhoiTatCa };
