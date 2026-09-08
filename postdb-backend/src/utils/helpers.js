const { pool } = require('../config/database');

// ─── Sinh mã vận đơn 19 ký tự ─────────────────────────────
// Cấu trúc 19 số, ngẫu nhiên hoàn toàn:
// [R1] (3 số)  : Ngẫu nhiên
// [R2] (5 số)  : Ngẫu nhiên
// [R3] (3 số)  : Ngẫu nhiên
// [P]  (5 số)  : Mã xã
// [W]  (2 số)  : Mã kho
// [R4] (1 số)  : Ngẫu nhiên checksum
function generateMaVanDon(maXaDich, maKhoDich, maTinh = '00') {
  // Tạo mã vận đơn hoàn toàn ngẫu nhiên để tránh phụ thuộc vào DB
  const random1 = Math.floor(Math.random() * 900 + 100).toString().padStart(3, '0');
  const random2 = Math.floor(Math.random() * 90000 + 10000).toString().padStart(5, '0');
  const random3 = Math.floor(Math.random() * 900 + 100).toString().padStart(3, '0');
  const xaPad   = maXaDich.toString().padStart(5, '0');
  const khoPad  = maKhoDich.toString().padStart(2, '0');
  const random4 = Math.floor(Math.random() * 10).toString();

  const maVanDon = `${random1}${random2}${xaPad}${random3}${khoPad}${random4}`;
  // Tổng: 3 + 5 + 5 + 3 + 2 + 1 = 19

  return { maVanDon };
}

// ─── Parse mã vận đơn 19 ký tự ───────────────────────────────
// Cấu trúc: [R1(3)][R2(5)][P(5)][R3(3)][W(2)][R4(1)] = 19
function parseMaVanDon(maVanDon) {
  if (!maVanDon || maVanDon.length !== 19) return null;

  const random1   = maVanDon.slice(0, 3);   // R1 (3)
  const random2   = maVanDon.slice(3, 8);   // R2 (5)
  const maXaDich  = maVanDon.slice(8, 13);  // P  (5)
  const random3   = maVanDon.slice(13, 16); // R3 (3)
  const maKhoDich = maVanDon.slice(16, 18); // W  (2)
  const random4   = maVanDon.slice(18, 19); // R4 (1)

  return { maXaDich, maKhoDich, random1, random2, random3, random4 };
}

// ─── Phân trang ───────────────────────────────────────────
function getPagination(query) {
  const page  = Math.max(1, parseInt(query.page)  || 1);
  const limit = Math.min(100, parseInt(query.limit) || 20);
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function paginatedResponse(res, data, total, page, limit) {
  return res.json({
    success:    true,
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
}

// ─── Wrapper async cho route handler ──────────────────────
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = {
  generateMaVanDon,
  parseMaVanDon,
  getPagination,
  paginatedResponse,
  asyncHandler,
};
