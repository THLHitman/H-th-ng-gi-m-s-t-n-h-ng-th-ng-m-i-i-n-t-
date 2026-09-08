# PostDB — AI Coding Agent Instructions

## Project Overview
**PostDB** is a Vietnamese postal delivery management system with role-based order tracking, QR scanning, and geographic integration via Vietmap API. Two-tier architecture: Express.js backend (Node.js) + Vue 3 frontend.

### Key Technologies
- **Backend:** Node.js, Express, MySQL 8, Multer (file uploads), JWT auth, Vietmap Geocoding APIs
- **Frontend:** Vue 3, Vite, Pinia stores, Tailwind CSS, Radix Vue components, MediaRecorder & HTML5 getUserMedia APIs (webcam recording)
- **External:** Vietmap (autocomplete, place details, geocoding, routing)

---

## Architecture & Data Flow

### System Tiers
1. **Frontend (Vue 3):** `postdb-frontend/src/` — role-based views, Pinia auth store, axios API client
2. **Backend API (Express):** `postdb-backend/src/` — REST endpoints, MySQL queries, external service calls, media uploads serving at `/uploads`
3. **Database:** MySQL 8 — roles (vai_tro), users (tai_khoan), orders (don_hang) with packaging evidence columns, postal codes (danh_muc), scanning history (quet_ma, including DONG_GOI milestone)

### Authentication & Authorization
- **Flow:** Login → JWT token issued → stored in localStorage → added to all requests via axios interceptor
- **Roles:** ADMIN, QUAN_LY (manager), KHO (warehouse), SHIPPER, KHACH_HANG (customer)
- **Middleware:** `src/middleware/auth.js` validates token and role per endpoint
- **Guards:** Frontend router meta rules, backend `authorize(...roles)` middleware

### Core Service: Vietmap Integration
Located: `postdb-backend/src/services/vietmap.service.js` (singleton pattern)

**Key methods:**
- `autocompleteAddress(text, limit)` → suggestions with ref_id
- `getPlaceByRefId(refId)` → full coordinates + address details
- `geocodeAddress(address)` → combines autocomplete + getPlace
- `reverseGeocode(lat, lng)` → address from coordinates
- `calculateRoute(lat1, lng1, lat2, lng2)` → distance/time
- `calculateMatrix(origins, destinations)` → multi-point optimization
- `validateCoordinates(lat, lng)` → sanity checks (range, type)

**Usage pattern:** Address input → geocode → coordinates saved → distance calculations → fee estimation

---

## Developer Workflows

### Running Locally
**Backend:**
```bash
cd postdb-backend
npm install
cp .env.example .env              # Configure DB_HOST, DB_USER, DB_PASSWORD, JWT_SECRET, VIETMAP_API_KEY
node src/update_schema.js         # Update database structure with packaging evidence columns
npm run dev                       # nodemon watch mode, port 3000
npm start                         # production
npm run seed                      # populate demo data
```

**Frontend:**
```bash
cd postdb-frontend
npm install
npm run dev                       # Vite dev server, port 5173
npm run build                     # production bundle
npm run preview                   # preview built bundle
```

### Key Commands
- **Test Vietmap integration:** `cd postdb-backend && node src/tests/vietmap-test.js`
- **Database health:** Backend logs "✅ Kết nối MySQL thành công" on startup
- **API health check:** `GET http://localhost:3000/health` returns `{status: 'ok', time}`

### Proxy Configuration
Frontend dev server proxies API calls and media files via `vite.config.js` (configured for both `/api` and `/uploads` → backend port 3000).

---

## Code Patterns & Conventions

### Backend Route Structure
```javascript
// routes/resource.js — thin layer
router.post('/', authenticate, authorize('ADMIN'), asyncHandler(controller.create))

// controllers/resourceController.js — business logic
const create = asyncHandler(async (req, res) => {
  const { validated_input } = req.body
  const result = await db_operation()
  res.json({ success: true, data: result })
})

// Wrap async handlers with asyncHandler() to auto-catch errors
```

### Database Patterns
- **Query style:** MySQL prepared statements via `pool.query(sql, [params])`
- **Transactions:** `const conn = await pool.getConnection(); await conn.beginTransaction()`
- **Timezone:** UTC+7 (Vietnamese time) configured at pool level
- **Charset:** utf8mb4 for Vietnamese characters

### Shipment ID Generation
`generateMaVanDon(maXaDich, maKhoDich, maTinh)` in `src/utils/helpers.js` produces 19-digit code with structure:
- Random (3) + Sequential (7 split) + Ward code (5) + Warehouse (2) + Province (2)
- Stored in `don_hang.ma_van_don` column

### Error Handling
- **Backend:** `errorHandler.js` middleware catches all errors, returns `{success: false, message, statusCode}`
- **Frontend:** axios interceptor catches 401 (expired token) → redirects to `/login`
- **Use:** `asyncHandler()` wrapper ensures errors propagate to middleware

### Pagination
`getPagination(query)` extracts page/limit (defaults: page=1, limit=20, max=100)
Response format: `{success, data[], pagination: {total, page, limit, totalPages}}`

### Frontend Stores (Pinia)
- **Auth store** (`stores/auth.js`): `isLoggedIn`, `token`, `user`, `role` — persists across navigation
- **Usage:** `const auth = useAuthStore()` in components/views
- **Logout:** `auth.logout()` clears token from localStorage

### Frontend API Service
`services/api.js` exports organized API groups:
- `authApi.login()`, `authApi.profile()`
- `donHangApi.list()`, `donHangApi.create()`, `donHangApi.track()`
- `quetMaApi.quet()` (scan action)
- `taiKhoanApi` (admin account management)
- `danhMucApi` (geocoding + postal code management)

---

## Key Files & Critical Paths

| File | Purpose | When to Edit |
|------|---------|--------------|
| [postdb-backend/src/services/vietmap.service.js](../postdb-backend/src/services/vietmap.service.js) | All Vietmap API integration | New geocoding features, API changes |
| [postdb-backend/src/controllers/donHangController.js](../postdb-backend/src/controllers/donHangController.js) | Order CRUD + auto-geocoding | Order creation/update logic, filtering |
| [postdb-backend/src/controllers/dongGoiController.js](../postdb-backend/src/controllers/dongGoiController.js) | Packaging media upload & status | Edit packaging API or storage path |
| [postdb-backend/src/middleware/auth.js](../postdb-backend/src/middleware/auth.js) | JWT + role checking | Permission rules, auth logic |
| [postdb-frontend/src/services/api.js](../postdb-frontend/src/services/api.js) | Frontend API client | New endpoints, request interceptors |
| [postdb-frontend/src/views/GiamSatDongGoiView.vue](../postdb-frontend/src/views/GiamSatDongGoiView.vue) | Customer webcam recording station | Edit camera overlay or MediaRecorder |
| [postdb-backend/src/utils/helpers.js](../postdb-backend/src/utils/helpers.js) | Shipment ID generation, pagination | ID format changes, helper functions |
| [postdb-backend/src/config/database.js](../postdb-backend/src/config/database.js) | MySQL connection pool | DB migration, connection tuning |

---

## Cross-Component Communication

1. **Order Creation:** Frontend form → geocode address → POST /api/don-hang → backend auto-geocodes recipient address → calculates distances → saves with coordinates → returns order ID
2. **QR Scanning:** Warehouse staff scans shipment ID → POST /api/quet-ma → backend logs scan event with timestamp & role → updates don_hang.trang_thai → returns updated order
3. **Smart Packaging:** See detailed workflow below.
4. **Role-Based Filtering:** Backend queries filter results by `req.user.ma_vai_tro` before returning data (e.g., SHIPPER only sees assigned deliveries)

---

## Smart Packaging Monitoring Flow

The Smart Packaging Monitoring feature allows customers (and admins) to record evidence of order packaging at their location before pickup. Below is the step-by-step flow:

```mermaid
flowchart TD
    Start([Bắt đầu]) --> InputMa[Nhập mã vận đơn & Gửi yêu cầu]
    InputMa --> CallGetAPI[Gọi API: GET /api/dong-goi/:ma_van_don]
    
    CallGetAPI --> CheckExist{Đơn hàng tồn tại?}
    CheckExist -- Không --> Err404[Lỗi 404: Không tìm thấy đơn hàng]
    CheckExist -- Có --> CheckOwner{Thuộc sở hữu của KH?<br/>(Hoặc vai trò ADMIN)}
    
    CheckOwner -- Không --> Err403[Lỗi 403: Không có quyền truy cập]
    CheckOwner -- Có --> CheckStatus{Trạng thái là 'CHO_LAY'?}
    
    CheckStatus -- Không --> Err400[Lỗi 400: Trạng thái không hợp lệ để đóng gói]
    CheckStatus -- Có --> RenderUI[Hiển thị thông tin & Bật Live Camera]
    
    RenderUI --> ClickStart[Bấm 'Bắt đầu ghi hình']
    ClickStart --> Record[MediaRecorder quay luồng video từ webcam]
    
    Record --> ClickStop[Bấm 'Hoàn thành đóng gói']
    ClickStop --> Capture[Dừng quay video & Chụp ảnh nhãn đơn hàng]
    
    Capture --> CallPostAPI[Gọi API: POST /api/dong-goi/:ma_van_don/xac-nhan]
    CallPostAPI --> RecheckStatus{Kiểm tra lại trạng thái 'CHO_LAY'?}
    
    RecheckStatus -- Không --> ErrRecheck[Lỗi 400: Đơn hàng đã thay đổi trạng thái]
    RecheckStatus -- Có --> SaveFiles[Lưu video (.webm) & ảnh (.jpg) vào /uploads/evidence/]
    
    SaveFiles --> DbTrans[Thực hiện Transaction trong DB]
    DbTrans --> UpdateDh[1. Cập nhật don_hang: đường dẫn video/ảnh, thoi_gian_dong_goi]
    UpdateDh --> InsertHistory[2. Thêm lịch sử quét: loai_quet='DONG_GOI', khach_hang_id, trang_thai_sau='CHO_LAY']
    
    InsertHistory --> Success([Hoàn thành thành công])
    
    Err404 --> End[Kết thúc với Lỗi]
    Err403 --> End
    Err400 --> End
    ErrRecheck --> End
```

### Detailed Steps:
1. **Initiate Packaging:** The customer inputs the 19-digit tracking number (`ma_van_don`) of their order.
2. **Backend Validation:**
   - Enforces role authorization (`KHACH_HANG` or `ADMIN`).
   - Ensures the order belongs to the requesting customer (`dh.kh_gui_id === user.khach_hang_id`).
   - Restricts packaging action only to orders in `CHO_LAY` (Chờ lấy) status.
3. **Capture Media:** 
   - Uses browser HTML5 `getUserMedia` to render webcam stream.
   - Records video through `MediaRecorder` API.
   - Takes a photo snapshot of the shipping label.
4. **Submit Evidence:** Uploads file contents via `multipart/form-data` to the backend.
5. **Persistence & Log:**
   - Saves files to `/uploads/evidence/`.
   - Executes a database transaction to update `don_hang` columns (`hinh_anh_dong_goi`, `video_dong_goi`, `thoi_gian_dong_goi`) and insert a new log row into `lich_su_quet` with `loai_quet = 'DONG_GOI'`, `khach_hang_id = user.khach_hang_id`, and `nhan_vien_id = null`.
   - Keeps the status as `CHO_LAY` for customer-packaged orders so the shipper can pick them up.
6. **Timeline Tracking:** Authenticated users (customers/admins) can track the order history and play back the video or view the photo proof. Public users do not see this evidence.

## Environment Configuration
Create `.env` in `postdb-backend/`:
```
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=password
DB_NAME=postdb
JWT_SECRET=your_jwt_secret_here
VIETMAP_API_KEY=your_vietmap_key_here
```

---

## Common Tasks for AI Agents

- **Adding new endpoint:** Create route → controller with `asyncHandler` → add auth middleware → test with cURL/Postman
- **Geocoding feature:** Use `vietmapService.geocodeAddress(address)` — always validate output coordinates before saving
- **New role with permissions:** Define in `vai_tro` table → add to `authorize()` calls → update frontend route meta rules
- **Bug in order display:** Check filtering in controller (role-based query) → verify JWT middleware → check frontend store sync
- **Frontend form validation:** Use component props + emit events — follow pattern in existing views (e.g., TaoDonHangView.vue)
