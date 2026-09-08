const { pool } = require('../config/database');
const { asyncHandler } = require('../utils/helpers');
const vietmapService = require('../services/vietmap.service');
const axios = require('axios');
const FormData = require('form-data');

// Haversine formula to calculate straight-line distance (in km)
function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

function deg2rad(deg) {
  return deg * (Math.PI / 180);
}

// ── TỈNH THÀNH ────────────────────────────────────────────

// GET /api/danh-muc/tinh-thanh
const getTinhThanh = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT tinh_id, ma_tinh, ten_tinh, cap FROM tinh_thanh ORDER BY ma_tinh'
  );
  res.json({ success: true, data: rows });
});

// ── XÃ PHƯỜNG ─────────────────────────────────────────────

// GET /api/danh-muc/xa-phuong?ma_tinh=01
const getXaPhuong = asyncHandler(async (req, res) => {
  const { ma_tinh } = req.query;

  if (!ma_tinh) {
    return res.status(400).json({ success: false, message: 'Thiếu ma_tinh' });
  }

  const [rows] = await pool.query(
    `SELECT xp.xa_id, xp.ma_xa, xp.ten_xa, xp.cap
     FROM xa_phuong xp
     JOIN tinh_thanh tt ON xp.tinh_id = tt.tinh_id
     WHERE tt.ma_tinh = ?
     ORDER BY xp.ma_xa`,
    [ma_tinh]
  );
  res.json({ success: true, data: rows });
});

// ── BƯU CỤC ───────────────────────────────────────────────

// GET /api/danh-muc/buu-cuc?ma_tinh=01&loai=kho
const getBuuCuc = asyncHandler(async (req, res) => {
  const { ma_tinh, loai } = req.query;

  const conditions = ['bc.trang_thai = 1'];
  const params     = [];

  if (ma_tinh) {
    conditions.push('tt.ma_tinh = ?');
    params.push(ma_tinh);
  }
  if (loai) {
    conditions.push('bc.loai_buu_cuc = ?');
    params.push(loai);
  }

  const [rows] = await pool.query(
    `SELECT bc.buu_cuc_id, bc.ma_buu_cuc, bc.ten_buu_cuc,
            bc.so_dien_thoai, bc.loai_buu_cuc, bc.dia_chi_id,
            dc.dia_chi_chi_tiet AS dia_chi,
            dc.lat AS lat,
            dc.lng AS lng,
            xp.ma_xa, xp.ten_xa, xp.cap,
            tt.ma_tinh, tt.ten_tinh
     FROM buu_cuc bc
     LEFT JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi
     JOIN xa_phuong xp ON dc.xa_id = xp.xa_id
     JOIN tinh_thanh tt ON xp.tinh_id = tt.tinh_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY tt.ma_tinh, bc.ma_buu_cuc`,
    params
  );
  res.json({ success: true, data: rows });
});

// GET /api/danh-muc/buu-cuc/:id
const getBuuCucById = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT bc.buu_cuc_id, bc.ma_buu_cuc, bc.ten_buu_cuc, dc.xa_id,
            bc.so_dien_thoai, bc.loai_buu_cuc, bc.trang_thai, bc.dia_chi_id,
            dc.dia_chi_chi_tiet AS dia_chi,
            dc.lat AS lat,
            dc.lng AS lng,
            dc.tinh_id AS dc_tinh_id, dc.xa_id AS dc_xa_id,
            xp.ma_xa, xp.ten_xa, tt.ma_tinh, tt.ten_tinh
     FROM buu_cuc bc
     LEFT JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi
     JOIN xa_phuong xp ON dc.xa_id = xp.xa_id
     JOIN tinh_thanh tt ON xp.tinh_id = tt.tinh_id
     WHERE bc.buu_cuc_id = ?`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy bưu cục' });
  res.json({ success: true, data: rows[0] });
});

// POST /api/danh-muc/buu-cuc  (ADMIN)
const createBuuCuc = asyncHandler(async (req, res) => {
  const { ma_buu_cuc, ten_buu_cuc, xa_id, dia_chi, so_dien_thoai, loai_buu_cuc, lat, lng } = req.body;

  if (!ma_buu_cuc || !ten_buu_cuc || !xa_id || !loai_buu_cuc) {
    return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' });
  }
  if (ma_buu_cuc.length !== 7) {
    return res.status(400).json({ success: false, message: 'ma_buu_cuc phải đúng 7 ký tự (5 mã xã + 2 thứ tự kho)' });
  }

  let finalDiaChi = dia_chi?.trim() || null;
  let finalLat = lat ?? null;
  let finalLng = lng ?? null;

  // Chuẩn hóa kiểu dữ liệu tọa độ nếu có gửi lên
  if (finalLat !== null && finalLat !== '') finalLat = Number(finalLat);
  if (finalLng !== null && finalLng !== '') finalLng = Number(finalLng);

  if ((finalLat !== null && Number.isNaN(finalLat)) || (finalLng !== null && Number.isNaN(finalLng))) {
    return res.status(400).json({ success: false, message: 'Tọa độ lat/lng không hợp lệ' });
  }
  if (finalLat !== null && (finalLat < -90 || finalLat > 90)) {
    return res.status(400).json({ success: false, message: 'Giá trị lat phải trong khoảng -90 đến 90' });
  }
  if (finalLng !== null && (finalLng < -180 || finalLng > 180)) {
    return res.status(400).json({ success: false, message: 'Giá trị lng phải trong khoảng -180 đến 180' });
  }

  // Nếu có địa chỉ nhưng chưa có tọa độ -> tự động geocode Vietmap
  if (finalDiaChi && (finalLat === null || finalLng === null)) {
    const geocodeResult = await vietmapService.geocodeAddress(finalDiaChi);
    if (!geocodeResult.success) {
      return res.status(400).json({
        success: false,
        message: `Không thể geocode địa chỉ: ${geocodeResult.error}`
      });
    }
    finalLat = geocodeResult.data.coordinates.lat;
    finalLng = geocodeResult.data.coordinates.lng;
    finalDiaChi = geocodeResult.data.standardizedAddress || finalDiaChi;
  }

  // Lấy tinh_id từ xa_id để điền vào bảng dia_chi
  const [[xaInfo]] = await pool.query(
    'SELECT tinh_id FROM xa_phuong WHERE xa_id = ?', [xa_id]
  );
  if (!xaInfo) return res.status(400).json({ success: false, message: 'Xã/phường không tồn tại' });

  // Sử dụng transaction để đảm bảo toàn vẹn dữ liệu
  const conn = await pool.getConnection();
  await conn.beginTransaction();
  try {
    // 1. Tạo bản ghi địa chỉ trong bảng dia_chi
    const [diaChiResult] = await conn.query(
      `INSERT INTO dia_chi (tinh_id, xa_id, dia_chi_chi_tiet, lat, lng)
       VALUES (?, ?, ?, ?, ?)`,
      [xaInfo.tinh_id, xa_id, finalDiaChi || '', finalLat, finalLng]
    );
    const idDiachi = diaChiResult.insertId;

    // 2. Tạo bưu cục với dia_chi_id trỏ vào bản ghi vừa tạo
    const [result] = await conn.query(
      `INSERT INTO buu_cuc (ma_buu_cuc, ten_buu_cuc, so_dien_thoai, loai_buu_cuc, dia_chi_id)
       VALUES (?,?,?,?,?)`,
      [ma_buu_cuc, ten_buu_cuc, so_dien_thoai || null, loai_buu_cuc, idDiachi]
    );

    await conn.commit();
    conn.release();

    res.status(201).json({
      success: true,
      message: 'Tạo bưu cục thành công',
      data: {
        buu_cuc_id: result.insertId,
        dia_chi_id: idDiachi,
        dia_chi: finalDiaChi,
        coordinates: finalLat !== null && finalLng !== null
          ? { lat: finalLat, lng: finalLng }
          : null,
      },
    });
  } catch (err) {
    await conn.rollback();
    conn.release();
    throw err;
  }
});

// POST /api/danh-muc/buu-cuc-gan-nhat
const getBuuCucGanNhat = asyncHandler(async (req, res) => {
  const { dia_chi, lat, lng } = req.body;

  let finalLat = lat !== undefined ? Number(lat) : null;
  let finalLng = lng !== undefined ? Number(lng) : null;
  let address = dia_chi;

  // Nếu không có tọa độ, dùng geocode để lấy
  if (address && (finalLat === null || finalLng === null)) {
    const geocodeResult = await vietmapService.geocodeAddress(address);
    if (!geocodeResult.success) {
      return res.status(400).json({ success: false, message: 'Không thể định vị được địa chỉ này để tìm bưu cục gần nhất' });
    }
    finalLat = geocodeResult.data.coordinates.lat;
    finalLng = geocodeResult.data.coordinates.lng;
  }

  if (finalLat === null || finalLng === null) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp tọa độ hoặc địa chỉ để tìm bưu cục' });
  }

  // Lấy tất cả bưu cục (hoặc giới hạn trong tỉnh nếu muốn nhanh hơn, nhưng đây ta lấy tất cả có tọa độ)
  const [buuCucs] = await pool.query(
    `SELECT bc.buu_cuc_id, bc.ma_buu_cuc, bc.ten_buu_cuc, bc.so_dien_thoai,
            dc.lat, dc.lng, dc.dia_chi_chi_tiet, tt.ten_tinh
     FROM buu_cuc bc
     JOIN dia_chi dc ON bc.dia_chi_id = dc.id_diachi
     JOIN xa_phuong xp ON dc.xa_id = xp.xa_id
     JOIN tinh_thanh tt ON xp.tinh_id = tt.tinh_id
     WHERE bc.trang_thai = 1 AND dc.lat IS NOT NULL AND dc.lng IS NOT NULL`
  );

  if (!buuCucs.length) {
    return res.status(404).json({ success: false, message: 'Không có bưu cục nào hoạt động' });
  }

  // Lọc bưu cục bằng khoảng cách đường chim bay (Haversine) để lấy top 5 gần nhất
  buuCucs.forEach(bc => {
    bc.straightDistance = getDistanceFromLatLonInKm(finalLat, finalLng, bc.lat, bc.lng);
  });
  
  buuCucs.sort((a, b) => a.straightDistance - b.straightDistance);
  const topBuuCucs = buuCucs.slice(0, 5);

  // Gọi Matrix API để tính khoảng cách di chuyển thực tế
  const origins = [[finalLat, finalLng]];
  const destinations = topBuuCucs.map(bc => [bc.lat, bc.lng]);

  const matrixResult = await vietmapService.calculateMatrix(origins, destinations);
  
  if (!matrixResult.success || !matrixResult.data || !matrixResult.data.distances) {
    // Nếu gọi API thất bại, fallback về khoảng cách đường chim bay
    return res.json({
      success: true,
      message: 'Lấy bưu cục gần nhất (dựa trên đường chim bay)',
      data: {
        buuCuc: topBuuCucs[0],
        distance_meters: Math.round(topBuuCucs[0].straightDistance * 1000)
      }
    });
  }

  // Distances là mảng 2 chiều, distances[0] chứa khoảng cách từ điểm nguồn (receiver) tới từng bưu cục đích
  const actualDistances = matrixResult.data.distances[0];
  
  let closestBuuCuc = null;
  let minDistance = Infinity;

  topBuuCucs.forEach((bc, index) => {
    const d = actualDistances[index];
    if (d !== undefined && d !== null && d < minDistance) {
      minDistance = d;
      closestBuuCuc = bc;
    }
  });

  if (!closestBuuCuc) {
    closestBuuCuc = topBuuCucs[0]; // Fallback
    minDistance = Math.round(closestBuuCuc.straightDistance * 1000);
  }

  res.json({
    success: true,
    data: {
      buuCuc: closestBuuCuc,
      distance_meters: minDistance,
      duration_seconds: matrixResult.data.durations ? matrixResult.data.durations[0][topBuuCucs.indexOf(closestBuuCuc)] : null,
      receiver_coordinates: { lat: finalLat, lng: finalLng }
    }
  });
});

// POST /api/danh-muc/geocode (ADMIN) - Chuyển địa chỉ thành tọa độ
const geocode = asyncHandler(async (req, res) => {
  const { dia_chi } = req.body;

  if (!dia_chi || !dia_chi.trim()) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập địa chỉ' });
  }

  const result = await vietmapService.geocodeAddress(dia_chi.trim());

  if (!result.success) {
    return res.status(400).json({ success: false, message: result.error });
  }

  res.json({
    success: true,
    data: result.data
  });
});

// GET /api/danh-muc/dia-chi-goi-y?text=...&limit=10 (ADMIN)
const autocompleteDiaChi = asyncHandler(async (req, res) => {
  const text = String(req.query.text || '').trim();
  const limit = req.query.limit;

  if (!text) {
    return res.status(400).json({ success: false, message: 'Thiếu text tìm kiếm' });
  }

  const result = await vietmapService.autocompleteAddress(text, limit);

  if (!result.success) {
    return res.status(400).json({ success: false, message: result.error });
  }

  res.json({
    success: true,
    data: result.data,
  });
});

// GET /api/danh-muc/dia-chi-chi-tiet?ref_id=... (ADMIN)
const getDiaChiChiTiet = asyncHandler(async (req, res) => {
  const refId = String(req.query.ref_id || '').trim();

  if (!refId) {
    return res.status(400).json({ success: false, message: 'Thiếu ref_id' });
  }

  const result = await vietmapService.getPlaceByRefId(refId);

  if (!result.success) {
    return res.status(400).json({ success: false, message: result.error });
  }

  res.json({
    success: true,
    data: result.data,
  });
});

// ── LOẠI HÀNG HÓA ─────────────────────────────────────────

// GET /api/danh-muc/loai-hang
const getLoaiHang = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT loai_hang_id, ma_loai, ten_loai, mo_ta,
            can_bao_quan_dac_biet, phu_thu_phan_tram, phu_thu_co_dinh
     FROM loai_hang_hoa WHERE trang_thai = 1 ORDER BY loai_hang_id`
  );
  res.json({ success: true, data: rows });
});

// ── DỊCH VỤ VẬN CHUYỂN ───────────────────────────────────

// GET /api/danh-muc/dich-vu
const getDichVu = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT dich_vu_id, ma_dich_vu, ten_dich_vu, mo_ta, co_ho_tro_cod
     FROM dich_vu_van_chuyen WHERE trang_thai = 1 ORDER BY dich_vu_id`
  );
  res.json({ success: true, data: rows });
});

// ── NHÂN VIÊN ─────────────────────────────────────────────

// GET /api/danh-muc/nhan-vien?buu_cuc_id=1&vai_tro=KHO
const getNhanVien = asyncHandler(async (req, res) => {
  const { buu_cuc_id, vai_tro } = req.query;

  const conditions = ['nv.trang_thai = 1'];
  const params     = [];

  if (buu_cuc_id) { conditions.push('nv.buu_cuc_id = ?'); params.push(buu_cuc_id); }
  if (vai_tro)    { conditions.push('vt.ma_vai_tro = ?'); params.push(vai_tro); }

  const [rows] = await pool.query(
    `SELECT nv.nv_id, nv.ma_nv, nv.ho_ten, nv.so_dien_thoai,
            vt.ma_vai_tro, vt.ten_vai_tro,
            bc.ma_buu_cuc, bc.ten_buu_cuc
     FROM nhan_vien nv
     JOIN vai_tro vt ON nv.vai_tro_id = vt.vai_tro_id
     LEFT JOIN buu_cuc bc ON nv.buu_cuc_id = bc.buu_cuc_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY nv.ma_nv`,
    params
  );
  res.json({ success: true, data: rows });
});

// POST /api/danh-muc/static-map — Proxy Vietmap Static Map API
// Nhận { lat, lng, address?, zoom?, size? } từ client
// Gọi Vietmap POST multipart/form-data, pipe ảnh PNG về

/**
 * Xóa dấu tiếng Việt → ASCII thuần (giống testmap.js dùng 'Test he thong')
 * Vietmap Static Map API có thể lỗi khi address chứa ký tự Unicode đặc biệt
 */
function toAsciiAddress(str) {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')  // xóa combining diacritics
    .replace(/[đĐ]/g, 'd')            // đ/Đ không normalize được bằng NFD thường
    .replace(/[^\x00-\x7F]/g, ' ')   // thay bất kỳ non-ASCII còn lại bằng space
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 50);
}

const getStaticMap = asyncHandler(async (req, res) => {
  const { lat, lng, address, zoom = 15, size = '600x400' } = req.body;

  if (!lat || !lng) {
    return res.status(400).json({ success: false, message: 'Thiếu lat hoặc lng' });
  }

  const apiKey = process.env.VIETMAP_STATIC_MAP_KEY || process.env.VIETMAP_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ success: false, message: 'Chưa cấu hình VIETMAP_API_KEY' });
  }

  // Xóa dấu tiếng Việt để tránh lỗi encoding với Vietmap API
  // (testmap.js dùng 'Test he thong' — ASCII thuần, không có dấu)
  const safeAddress = toAsciiAddress(address) || 'Buu cuc';

  const form = new FormData();
  // Dùng Number thuần túy — đúng theo chuẩn testmap.js đã chạy thành công
  form.append('lat',     parseFloat(lat));
  form.append('lng',     parseFloat(lng));
  form.append('apikey',  apiKey);
  form.append('zoom',    parseInt(zoom, 10));
  form.append('size',    String(size));
  form.append('address', safeAddress);  // luôn gửi address (giống testmap.js)

  console.log('[StaticMap] Gọi Vietmap:', { lat, lng, zoom, size, safeAddress });

  try {
    const response = await axios.post(
      'https://maps.vietmap.vn/api/maps/statics/tm',
      form,
      {
        headers: form.getHeaders(),
        responseType: 'arraybuffer',
        timeout: 30000,           // tăng từ 15s → 30s (Vietmap đôi khi chậm)
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      }
    );

    const contentType = response.headers['content-type'] || '';
    console.log('[StaticMap] OK — status:', response.status, '| content-type:', contentType, '| size:', response.data?.length, 'bytes');

    // Nếu API trả về JSON/text thay vì ảnh → lỗi
    if (!contentType.includes('image')) {
      const text = Buffer.from(response.data).toString('utf-8').substring(0, 500);
      console.error('[StaticMap] Vietmap trả về không phải ảnh:', text);
      return res.status(502).json({ success: false, message: 'VietMap API trả về lỗi', detail: text });
    }

    res.set('Content-Type', contentType);
    res.set('Cache-Control', 'public, max-age=300'); // cache 5 phút
    res.send(Buffer.from(response.data));
  } catch (err) {
    const status  = err.response?.status;
    const errData = err.response?.data
      ? Buffer.from(err.response.data).toString('utf-8').substring(0, 500)
      : err.message;
    console.error('[StaticMap] Lỗi gọi Vietmap — HTTP', status, '|', errData);
    res.status(status || 500).json({
      success: false,
      message: 'Lỗi gọi VietMap Static Map API',
      detail: errData,
    });
  }
});

const getVietmapKey = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    apiKey: process.env.VIETMAP_STATIC_MAP_KEY
  });
});

module.exports = {
  getTinhThanh, getXaPhuong,
  getBuuCuc, getBuuCucById, createBuuCuc, getBuuCucGanNhat, geocode, autocompleteDiaChi, getDiaChiChiTiet,
  getLoaiHang, getDichVu, getNhanVien, getStaticMap, getVietmapKey,
};
