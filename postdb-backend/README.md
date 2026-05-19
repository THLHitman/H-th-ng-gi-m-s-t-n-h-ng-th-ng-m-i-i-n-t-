# PostDB Backend — Node.js + Express + MySQL

## Cài đặt

```bash
npm install
cp .env.example .env    # chỉnh thông tin DB và JWT_SECRET
npm run dev             # development (nodemon)
npm start               # production
```

## Cấu trúc thư mục

```
src/
├── app.js                      # Entry point
├── config/
│   └── database.js             # MySQL connection pool
├── middleware/
│   ├── auth.js                 # JWT authenticate + authorize + canScan
│   └── errorHandler.js         # Global error handler
├── controllers/
│   ├── authController.js       # Login, profile, đổi mật khẩu
│   ├── donHangController.js    # CRUD đơn hàng + filter theo vai trò
│   ├── quetMaController.js     # Quét mã + lịch sử
│   ├── taiKhoanController.js   # Quản lý tài khoản (ADMIN)
│   └── danhMucController.js    # Tỉnh, xã, bưu cục, loại hàng, dịch vụ
├── routes/
│   ├── auth.js
│   ├── donHang.js
│   ├── quetMa.js
│   ├── taiKhoan.js
│   └── danhMuc.js
└── utils/
    └── helpers.js              # Sinh mã vận đơn, phân trang, asyncHandler
```

---

## API Endpoints

### 🔐 Auth
| Method | Endpoint               | Mô tả                    | Auth |
|--------|------------------------|--------------------------|------|
| POST   | /api/auth/login        | Đăng nhập → nhận token   | ❌   |
| GET    | /api/auth/profile      | Thông tin tài khoản       | ✅   |
| PUT    | /api/auth/change-password | Đổi mật khẩu          | ✅   |

**Login request:**
```json
{ "username": "admin", "password": "Password@123" }
```
**Login response:**
```json
{
  "success": true,
  "token": "eyJhbGc...",
  "user": { "username": "admin", "ma_vai_tro": "ADMIN", ... }
}
```
> Thêm header `Authorization: Bearer <token>` cho các request tiếp theo.

---

### 📦 Đơn hàng
| Method | Endpoint                  | Mô tả                     | Quyền              |
|--------|---------------------------|---------------------------|--------------------|
| GET    | /api/don-hang             | Danh sách (filter theo role)| Tất cả            |
| GET    | /api/don-hang/:ma_van_don | Chi tiết + lịch sử quét   | Tất cả             |
| POST   | /api/don-hang             | Tạo đơn mới               | ADMIN, KHO, QL     |
| PUT    | /api/don-hang/:ma_van_don | Cập nhật ghi chú/cước phí | ADMIN, KHO         |

**GET /api/don-hang query params:**
```
?page=1&limit=20&trang_thai=TAI_KHO&ma_tinh=01&keyword=Nguyễn
```

**POST /api/don-hang body:**
```json
{
  "buu_cuc_dich_id": 1,
  "ten_nguoi_nhan": "Nguyễn Văn A",
  "sdt_nguoi_nhan": "0901234567",
  "dia_chi_nhan": "5 Lê Lợi, HN",
  "xa_nhan_id": 10,
  "loai_hang_id": 1,
  "dich_vu_id": 1,
  "trong_luong_thuc": 2.5,
  "cuoc_phi": 85000,
  "cod_tien_thu": 0
}
```

---

### 📡 Quét mã
| Method | Endpoint                        | Mô tả              | Quyền              |
|--------|---------------------------------|--------------------|--------------------|
| POST   | /api/quet-ma                    | Quét mã vận đơn    | ADMIN, KHO, SHIPPER|
| GET    | /api/quet-ma/lich-su/:ma_van_don | Lịch sử quét      | Tất cả             |

**POST /api/quet-ma body:**
```json
{
  "ma_van_don": "48200000150019201",
  "loai_quet": "QUET_KHO_NHAP",
  "gps_lat": 21.0285,
  "gps_lng": 105.8542,
  "ghi_chu": null
}
```

**loai_quet hợp lệ:**
| Giá trị          | Vai trò    | Trạng thái mới    |
|------------------|------------|-------------------|
| QUET_KHO_NHAP    | KHO        | TAI_KHO           |
| QUET_KHO_XUAT    | KHO        | DANG_VAN_CHUYEN   |
| QUET_SHIP_NHAN   | SHIPPER    | DANG_PHAT         |
| QUET_SHIP_GIAO   | SHIPPER    | DA_GIAO           |
| QUET_THAT_BAI    | SHIPPER    | GIAO_THAT_BAI     |

---

### 👥 Tài khoản (ADMIN only)
| Method | Endpoint                        | Mô tả               |
|--------|---------------------------------|---------------------|
| GET    | /api/tai-khoan                  | Danh sách tài khoản |
| POST   | /api/tai-khoan                  | Tạo tài khoản mới   |
| PUT    | /api/tai-khoan/:id/trang-thai   | Khóa/mở tài khoản   |
| PUT    | /api/tai-khoan/:id/reset-password | Reset mật khẩu    |

---

### 🗂️ Danh mục
| Method | Endpoint                   | Mô tả                          | Quyền       |
|--------|----------------------------|--------------------------------|-------------|
| GET    | /api/danh-muc/tinh-thanh   | 34 tỉnh/thành phố              | Tất cả      |
| GET    | /api/danh-muc/xa-phuong    | Xã/phường theo tỉnh (?ma_tinh) | Tất cả      |
| GET    | /api/danh-muc/buu-cuc      | Bưu cục (?ma_tinh, ?loai)      | Tất cả      |
| GET    | /api/danh-muc/buu-cuc/:id  | Chi tiết bưu cục               | Tất cả      |
| POST   | /api/danh-muc/buu-cuc      | Thêm bưu cục                   | ADMIN       |
| GET    | /api/danh-muc/loai-hang    | Danh mục loại hàng             | Tất cả      |
| GET    | /api/danh-muc/dich-vu      | Danh mục dịch vụ               | Tất cả      |
| GET    | /api/danh-muc/nhan-vien    | Danh sách nhân viên            | ADMIN, QL   |

---

## Phân quyền theo vai trò

| Vai trò     | Xem đơn          | Tạo đơn | Quét mã       | Quản lý TK |
|-------------|------------------|---------|---------------|------------|
| ADMIN       | Tất cả           | ✅       | Tất cả loại  | ✅          |
| QUAN_LY     | Tất cả           | ✅       | ❌            | ❌          |
| KHO         | Tại kho mình     | ✅       | NHAP / XUAT  | ❌          |
| SHIPPER     | Tuyến mình       | ❌       | SHIP_*        | ❌          |
| KHACH_HANG  | Đơn của mình     | ❌       | ❌            | ❌          |

---

## Mã vận đơn 18 ký tự

```
4 8 2  |  0 0 0 0 0 0 1 5  |  0 0 1 9 2  |  0 1
Rand       Seq tăng dần       Mã xã đích    Kho
 (3)            (8)                (5)       (2)
```
- **3 Random**: chống đoán mã
- **8 Seq**: auto-increment toàn hệ thống
- **5 Mã xã**: mã xã/phường đích theo QĐ 19/2025/QĐ-TTg
- **2 Mã kho**: `01`=kho TT, `02`=điểm phát, `03`=hub
