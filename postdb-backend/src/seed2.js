// /**
//  * Seed v5.1 — Chỉ seed vai_tro + tai_khoan
//  * Xóa sạch toàn bộ dữ liệu trước khi seed.
//  * Chạy: node src/seed2.js
//  */

// require('dotenv').config();
// const bcrypt = require('bcrypt');
// const { pool, testConnection } = require('./config/database');

// async function seed() {
//   await testConnection();
//   const conn = await pool.getConnection();

//   try {
//     /* ── Xóa sạch toàn bộ (ngược FK dependency) ───────────── */
//     console.log('🧹 Xóa toàn bộ dữ liệu cũ...');
//     await conn.query('SET FOREIGN_KEY_CHECKS = 0');
//     const tables = [
//       'lich_su_quet', 'don_hang', 'tai_khoan',
//       'nhan_vien', 'khach_hang', 'buu_cuc',
//       'dia_chi',
//       'vai_tro', 'dich_vu_van_chuyen', 'loai_hang_hoa',
//       'xa_phuong', 'tinh_thanh',
//     ];
//     for (const t of tables) {
//       await conn.query(`DELETE FROM \`${t}\``);
//       await conn.query(`ALTER TABLE \`${t}\` AUTO_INCREMENT = 1`);
//     }
//     await conn.query('SET FOREIGN_KEY_CHECKS = 1');
//     console.log('✅ Đã xóa sạch tất cả bảng.');

//     await conn.beginTransaction();

//     /* ── 1. VAI_TRO ────────────────────────────────────────── */
//     await conn.query(`
//       INSERT INTO vai_tro (vai_tro_id, ma_vai_tro, ten_vai_tro, mo_ta) VALUES
//         (1, 'ADMIN',      'Quản trị viên',       'Toàn quyền hệ thống'),
//         (2, 'QUAN_LY',    'Quản lý bưu cục',     'Quản lý hoạt động tại bưu cục'),
//         (3, 'KHO',        'Nhân viên kho',        'Xử lý hàng tại kho, quét mã'),
//         (4, 'SHIPPER',    'Nhân viên giao hàng',  'Lấy hàng & giao hàng cuối cùng'),
//         (5, 'KHACH_HANG', 'Khách hàng',           'Theo dõi đơn hàng của mình')
//     `);
//     console.log('✅ vai_tro (5)');

//     /* ── 2. NHAN_VIEN (cần cho tai_khoan nhân viên) ─────────── */
//     await conn.query(`
//       INSERT INTO nhan_vien (nv_id, ma_nv, ho_ten, buu_cuc_id, vai_tro_id, so_dien_thoai, ten_vi_tri_mo_ta) VALUES
//         (1, 'NV001', 'Nguyễn Văn Admin', NULL, 1, '0901000001', 'Quản trị viên hệ thống')
//     `);
//     console.log('✅ nhan_vien (1 — admin)');

//     /* ── 3. TAI_KHOAN ──────────────────────────────────────── */
//     const accounts = [
//       { username: 'admin',      password: 'admin123',   vai_tro_id: 1, nv_id: 1,    kh_id: null },
//       { username: 'quanly1',    password: 'quanly1',    vai_tro_id: 2, nv_id: null, kh_id: null },
//       { username: 'kho1',       password: 'kho123',     vai_tro_id: 3, nv_id: null, kh_id: null },
//       { username: 'kho2',       password: 'kho123',     vai_tro_id: 3, nv_id: null, kh_id: null },
//       { username: 'shipper1',   password: 'shipper1',   vai_tro_id: 4, nv_id: null, kh_id: null },
//       { username: 'shipper2',   password: 'shipper2',   vai_tro_id: 4, nv_id: null, kh_id: null },
//     ];

//     for (const acc of accounts) {
//       const hash = await bcrypt.hash(acc.password, 10);
//       await conn.query(
//         `INSERT INTO tai_khoan (username, password_hash, vai_tro_id, nhan_vien_id, khach_hang_id, trang_thai)
//          VALUES (?, ?, ?, ?, ?, 'active')`,
//         [acc.username, hash, acc.vai_tro_id, acc.nv_id, acc.kh_id]
//       );
//       console.log(`  ✅ ${acc.username} / ${acc.password}`);
//     }

//     await conn.commit();

//     console.log('\n🎉 Seed hoàn thành!');
//     console.log('─'.repeat(50));
//     console.log('  admin    / admin123  → ADMIN');
//     console.log('  quanly1  / quanly1   → QUAN_LY');
//     console.log('  kho1     / kho123    → KHO');
//     console.log('  kho2     / kho123    → KHO');
//     console.log('  shipper1 / shipper1  → SHIPPER');
//     console.log('  shipper2 / shipper2  → SHIPPER');
//     console.log('─'.repeat(50));

//   } catch (err) {
//     await conn.rollback();
//     console.error('❌ Seed thất bại:', err.message);
//     throw err;
//   } finally {
//     conn.release();
//     process.exit(0);
//   }
// }

// seed();
//     await conn.query(`
//       INSERT INTO dich_vu_van_chuyen (dich_vu_id, ma_dich_vu, ten_dich_vu, mo_ta, thoi_gian_du_kien_h, co_ho_tro_cod) VALUES
//         (1, 'HKNN',  'Hỏa Tốc Nội Ngày',  'Giao trong ngày, nội thành',     4,   TRUE),
//         (2, 'NHANH', 'Nhanh 1-2 ngày',     'Giao 1-2 ngày làm việc',         36,  TRUE),
//         (3, 'TC',    'Tiêu Chuẩn',         'Giao 2-4 ngày làm việc',         72,  TRUE),
//         (4, 'TK',    'Tiết Kiệm',          'Giao 4-7 ngày, giá ưu đãi',      120, FALSE),
//         (5, 'DP',    'Đặc Phẩm',           'Hàng đặc biệt, bảo hiểm cao',    48,  FALSE)
//     `);
//     console.log('✅ dich_vu_van_chuyen');