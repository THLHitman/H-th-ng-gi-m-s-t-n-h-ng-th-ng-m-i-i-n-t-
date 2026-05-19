// /**
//  * Seed script v4.0 — Khớp với PostDB v4.0 schema
//  * Chạy: npm run seed
//  *
//  * Thứ tự INSERT theo FK dependency:
//  *   tinh_thanh → xa_phuong → buu_cuc
//  *   loai_hang_hoa, dich_vu_van_chuyen, vai_tro (độc lập)
//  *   khach_hang → nhan_vien → tai_khoan → don_hang
//  */

// require('dotenv').config();
// const bcrypt = require('bcrypt');
// const { pool, testConnection } = require('./config/database');

// async function seed() {
//   await testConnection();
//   const conn = await pool.getConnection();

//   try {
//     /* ─── Xóa dữ liệu cũ (ngược FK dependency) ─────────────── */
//     console.log('🧹 Xóa dữ liệu cũ...');
//     await conn.query('SET FOREIGN_KEY_CHECKS = 0');
//     const tables = [
//       'lich_su_quet', 'don_hang', 'tai_khoan',
//       'nhan_vien', 'khach_hang', 'buu_cuc',
//       'vai_tro', 'dich_vu_van_chuyen', 'loai_hang_hoa',
//       'xa_phuong', 'tinh_thanh',
//     ];
//     for (const t of tables) {
//       await conn.query(`DELETE FROM ${t}`);
//       await conn.query(`ALTER TABLE ${t} AUTO_INCREMENT = 1`);
//     }
//     await conn.query('SET FOREIGN_KEY_CHECKS = 1');

//     await conn.beginTransaction();

//     await conn.query(`
//       INSERT INTO buu_cuc (buu_cuc_id, ma_buu_cuc, ten_buu_cuc, xa_id, dia_chi, so_dien_thoai, loai_buu_cuc) VALUES
//         (1, '0000101', 'Kho Trung Tâm Phúc Xá',    1, '10 Phúc Xá, Ba Đình, Hà Nội',          '0241000001', 'kho'),
//         (2, '0001902', 'Điểm Phát Trúc Bạch',       2, '5 Trúc Bạch, Ba Đình, Hà Nội',          '0241000002', 'phat'),
//         (3, '0019201', 'Kho Dịch Vọng',             3, '15 Dịch Vọng, Cầu Giấy, Hà Nội',        '0241000003', 'kho'),
//         (4, '2743301', 'Kho Trung Tâm Bến Nghé',    4, '100 Lê Lợi, Q.1, TP.HCM',               '0281000001', 'kho'),
//         (5, '2750502', 'Điểm Phát Tân Định',         5, '25 Trần Quang Khải, Q.1, TP.HCM',       '0281000002', 'phat'),
//         (6, '2019403', 'Hub Trung Chuyển Đà Nẵng',  6, '200 Điện Biên Phủ, Hải Châu, Đà Nẵng',  '0511000001', 'hub')
//     `);
//     console.log('✅ buu_cuc');


//     await conn.query(`
//       INSERT INTO dich_vu_van_chuyen (dich_vu_id, ma_dich_vu, ten_dich_vu, mo_ta, thoi_gian_du_kien_h, co_ho_tro_cod) VALUES
//         (1, 'HKNN',  'Hỏa Tốc Nội Ngày',  'Giao trong ngày, nội thành',     4,   TRUE),
//         (2, 'NHANH', 'Nhanh 1-2 ngày',     'Giao 1-2 ngày làm việc',         36,  TRUE),
//         (3, 'TC',    'Tiêu Chuẩn',         'Giao 2-4 ngày làm việc',         72,  TRUE),
//         (4, 'TK',    'Tiết Kiệm',          'Giao 4-7 ngày, giá ưu đãi',      120, FALSE),
//         (5, 'DP',    'Đặc Phẩm',           'Hàng đặc biệt, bảo hiểm cao',    48,  FALSE)
//     `);
//     console.log('✅ dich_vu_van_chuyen');

//     /* ─── 6. VAI_TRO ─────────────────────────────────────────── */
//     await conn.query(`
//       INSERT INTO vai_tro (vai_tro_id, ma_vai_tro, ten_vai_tro, mo_ta) VALUES
//         (1, 'ADMIN',      'Quản trị viên',       'Toàn quyền hệ thống'),
//         (2, 'QUAN_LY',    'Quản lý bưu cục',     'Quản lý hoạt động tại bưu cục'),
//         (3, 'KHO',        'Nhân viên kho',        'Xử lý hàng tại kho, quét mã nhập/xuất'),
//         (4, 'SHIPPER',    'Nhân viên giao hàng',  'Lấy hàng & giao hàng cuối cùng'),
//         (5, 'KHACH_HANG', 'Khách hàng',           'Theo dõi đơn hàng của mình')
//     `);
//     console.log('✅ vai_tro');

//     /* ─── 7. KHACH_HANG ──────────────────────────────────────── */
//     await conn.query(`
//       INSERT INTO khach_hang (kh_id, ma_kh, ho_ten, so_dien_thoai, email, dia_chi, xa_id, loai_kh) VALUES
//         (1, 'KH001', 'Đặng Văn Khách', '0912345671', 'khach1@example.com', '10 Bà Triệu, Hà Nội',    1, 'ca_nhan'),
//         (2, 'KH002', 'Hoàng Thị Hoa',  '0912345672', 'khach2@example.com', '20 Nguyễn Huệ, TP.HCM',  4, 'ca_nhan'),
//         (3, 'KH003', 'Công ty ABC',     '0912345673', 'abc@company.vn',     '50 Lê Duẩn, Đà Nẵng',    6, 'doanh_nghiep')
//     `);
//     console.log('✅ khach_hang');

//     /* ─── 8. NHAN_VIEN ───────────────────────────────────────── */
//     // nhan_vien.vai_tro_id NOT NULL → bắt buộc phải điền
//     await conn.query(`
//       INSERT INTO nhan_vien (nv_id, ma_nv, ho_ten, buu_cuc_id, vai_tro_id, so_dien_thoai, ten_vi_tri_mo_ta) VALUES
//         (1, 'NV001', 'Nguyễn Văn Admin',   NULL, 1, '0901000001', 'Quản trị viên hệ thống'),
//         (2, 'NV002', 'Trần Thị Quản Lý',   1,    2, '0901000002', 'Quản lý Kho Phúc Xá'),
//         (3, 'NV003', 'Lê Văn Kho HN',      1,    3, '0901000003', 'Kho Trung Tâm Phúc Xá'),
//         (4, 'NV004', 'Phạm Văn Shipper HN', 2,   4, '0901000004', 'Tuyến Trúc Bạch - Ba Đình'),
//         (5, 'NV005', 'Đỗ Thị Kho HCM',    4,    3, '0901000005', 'Kho Bến Nghé TP.HCM'),
//         (6, 'NV006', 'Vũ Văn Shipper HCM', 5,    4, '0901000006', 'Tuyến Tân Định - Q.1')
//     `);
//     console.log('✅ nhan_vien');

//     /* ─── 9. TAI_KHOAN ───────────────────────────────────────── */
//     const SALT = 12;
//     const accounts = [
//       { username: 'admin',      password: 'admin123',   vai_tro_id: 1, nv_id: 1,    kh_id: null },
//       { username: 'quanly1',    password: 'quanly1',    vai_tro_id: 2, nv_id: 2,    kh_id: null },
//       { username: 'kho1',       password: 'kho123',     vai_tro_id: 3, nv_id: 3,    kh_id: null },
//       { username: 'shipper1',   password: 'shipper1',   vai_tro_id: 4, nv_id: 4,    kh_id: null },
//       { username: 'kho2',       password: 'kho123',     vai_tro_id: 3, nv_id: 5,    kh_id: null },
//       { username: 'shipper2',   password: 'shipper2',   vai_tro_id: 4, nv_id: 6,    kh_id: null },
//       { username: 'khachhang1', password: 'khachhang1', vai_tro_id: 5, nv_id: null, kh_id: 1 },
//       { username: 'khachhang2', password: 'khachhang2', vai_tro_id: 5, nv_id: null, kh_id: 2 },
//       { username: 'khachhang3', password: 'khachhang3', vai_tro_id: 5, nv_id: null, kh_id: 3 },
//     ];

//     for (const acc of accounts) {
//       const hash = await bcrypt.hash(acc.password, SALT);
//       await conn.query(
//         `INSERT INTO tai_khoan
//            (username, password_hash, vai_tro_id, nhan_vien_id, khach_hang_id, trang_thai)
//          VALUES (?, ?, ?, ?, ?, 'active')`,
//         [acc.username, hash, acc.vai_tro_id, acc.nv_id, acc.kh_id]
//       );
//       console.log(`  ✅ tai_khoan: ${acc.username} / ${acc.password}`);
//     }

//     /* ─── 10. DON_HANG (3 mẫu test) ─────────────────────────── */
//     // ma_van_don CHAR(18) = rand(3) + seq(8) + ma_xa(5) + ma_kho(2)
//     await conn.query(`
//       INSERT INTO don_hang
//         (don_hang_id, ma_van_don,           seg_random, seq_num, ma_xa_dich, ma_kho_dich,
//          buu_cuc_dich_id, kh_gui_id, ten_nguoi_nhan, sdt_nguoi_nhan, dia_chi_nhan, xa_nhan_id,
//          loai_hang_id, dich_vu_id, trong_luong_thuc, cuoc_phi, cod_tien_thu, trang_thai)
//       VALUES
//         (1, 'A1B000000010019201', 'A1B', 1, '00192', '01',
//          3, 2, 'Đặng Văn Khách',  '0912345671', '10 Bà Triệu, Ba Đình, Hà Nội', 1,
//          2, 2, 0.50, 35000,  0,      'TAI_KHO'),

//         (2, 'C2D000000022743301', 'C2D', 2, '27433', '01',
//          4, 1, 'Hoàng Thị Hoa',   '0912345672', '20 Nguyễn Huệ, Q.1, TP.HCM',  4,
//          1, 1, 0.10, 55000,  200000, 'DANG_PHAT'),

//         (3, 'E3F000000030000101', 'E3F', 3, '00001', '01',
//          1, 3, 'Lê Văn Test',      '0912345600', '15 Phúc Xá, Ba Đình, Hà Nội', 1,
//          3, 3, 2.00, 45000,  0,      'CHO_LAY')
//     `);
//     console.log('✅ don_hang (3 đơn mẫu)');

//     await conn.commit();

//     console.log('\n🎉 Seed v4.0 hoàn thành!');
//     console.log('─'.repeat(52));
//     console.log('Tài khoản test:');
//     console.log('  admin      / admin123    → ADMIN      (toàn quyền)');
//     console.log('  quanly1    / quanly1     → QUAN_LY    (Kho Phúc Xá)');
//     console.log('  kho1       / kho123      → KHO        (Kho Phúc Xá - HN)');
//     console.log('  kho2       / kho123      → KHO        (Kho Bến Nghé - HCM)');
//     console.log('  shipper1   / shipper1    → SHIPPER    (Hà Nội)');
//     console.log('  shipper2   / shipper2    → SHIPPER    (TP.HCM)');
//     console.log('  khachhang1 / khachhang1  → KHACH_HANG');
//     console.log('  khachhang2 / khachhang2  → KHACH_HANG');
//     console.log('  khachhang3 / khachhang3  → KHACH_HANG');
//     console.log('─'.repeat(52));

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
