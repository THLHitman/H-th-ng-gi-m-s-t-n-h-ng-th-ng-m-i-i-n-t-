const { pool } = require('../config/database');

// ─── Sinh mã vận đơn 19 ký tự ─────────────────────────────
// Cấu trúc 19 số, trộn lẫn các phần:
// [R1] (3 số)  : Ngẫu nhiên
// [S1,S2,S3]   : 7 số seq tăng dần, chia S1(2) + S2(3) + S3(2)
// [P]  (5 số)  : Mã xã
// [W]  (2 số)  : Mã kho
// [R2] (2 số)  : Mã tỉnh
// Chuỗi: [R1][S1][P][S2][W][S3][R2]
// Tổng: 3 + 2 + 5 + 3 + 2 + 2 + 2 = 19
async function generateMaVanDon(maXaDich, maKhoDich, maTinh = '00') {
  // Lấy seq_num tiếp theo
  const [rows] = await pool.query(
    'SELECT COALESCE(MAX(seq_num), 0) + 1 AS next_seq FROM don_hang'
  );
  const seq = rows[0].next_seq;

  const random  = Math.floor(Math.random() * 900 + 100).toString().padStart(3, '0'); // R1: 3 số
  const seqPad  = seq.toString().padStart(7, '0');                                   // 7 số cho S1+S2+S3
  const s1      = seqPad.slice(0, 2);                                               // S1: 2 số
  const s2      = seqPad.slice(2, 5);                                               // S2: 3 số
  const s3      = seqPad.slice(5, 7);                                               // S3: 2 số
  const xaPad   = maXaDich.toString().padStart(5, '0');                              // P: 5 số
  const khoPad  = maKhoDich.toString().padStart(2, '0');                             // W: 2 số
  const tinhPad = maTinh.toString().padStart(2, '0');                                // R2: 2 số mã tỉnh

  const maVanDon = `${random}${s1}${xaPad}${s2}${khoPad}${s3}${tinhPad}`;

  return { maVanDon, seqNum: seq, segRandom: random };
}

// ─── Parse mã vận đơn 19 ký tự ───────────────────────────────
// Cấu trúc: [R1(3)][S1(2)][P(5)][S2(3)][W(2)][S3(2)][R2(2)] = 19
function parseMaVanDon(maVanDon) {
  if (!maVanDon || maVanDon.length !== 19) return null;

  const segRandom = maVanDon.slice(0, 3);   // R1 (3)
  const s1        = maVanDon.slice(3, 5);   // S1 (2)
  const maXaDich  = maVanDon.slice(5, 10);  // P  (5)
  const s2        = maVanDon.slice(10, 13); // S2 (3)
  const maKhoDich = maVanDon.slice(13, 15); // W  (2)
  const s3        = maVanDon.slice(15, 17); // S3 (2)
  const maTinh    = maVanDon.slice(17, 19); // R2 (2)

  const seqNum = parseInt(`${s1}${s2}${s3}`, 10);

  return { segRandom, seqNum, maXaDich, maKhoDich, maTinh };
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
