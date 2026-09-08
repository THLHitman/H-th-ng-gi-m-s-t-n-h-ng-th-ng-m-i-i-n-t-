# PostDB - System Wiki for AI Agents

## 1. Project Overview
**PostDB** is a Vietnamese postal delivery management system. It provides role-based order tracking, QR code package scanning, and geographic location integration using the Vietmap API.
- **Backend Workspace**: `postdb-backend/` (Node.js, Express, MySQL 8)
- **Frontend Workspace**: `postdb-frontend/` (Vue 3, Vite, Tailwind CSS, Pinia)

## 2. System Architecture & Components

### Database Schema (MySQL 8)
- **`vai_tro` (Roles)**: `ADMIN`, `QUAN_LY` (Manager), `KHO` (Warehouse), `SHIPPER`, `KHACH_HANG` (Customer).
- **`tai_khoan` (Users)**: Holds login credentials, linked to `nhan_vien` (staff) or `khach_hang` (customer).
- **`don_hang` (Orders)**: Central entity storing order details, sender/receiver, shipment ID (19 digits), routing logic, and statuses.
- **`lich_su_quet` (Scan History)**: Records every time a package is scanned, tracking employee, hub, and timestamp.
- **Directory Tables**: `tinh_thanh`, `xa_phuong`, `buu_cuc` maintain administrative boundaries and postal routing rules.

### Backend (`postdb-backend/`)
- **API Layer**: Express router handles HTTP. Routes map to thin controller files (`routes/` -> `controllers/`).
- **Authentication**: JWT structured. Handled in `middleware/auth.js` (`authenticate`, `authorize`, `canScan`).
- **Services (`vietmap.service.js`)**: A singleton class interacting with external mapping logic:
  - `autocompleteAddress(text)`
  - `getPlaceByRefId(refId)`
  - `geocodeAddress(address)`
  - `reverseGeocode(lat, lng)`
  - `calculateRoute(lat1, lng1, lat2, lng2)`
- **Helpers (`utils/helpers.js`)**:
  - `generateMaVanDon(maXaDich, maKhoDich, maTinh)`: Generates shipment tracking IDs.
  - `getPagination(query)`: Standardizes database pagination limits and responses.

### Frontend (`postdb-frontend/`)
- **Store (`stores/auth.js`)**: Pinia store persisting JWT token, login status, and user role.
- **API Services (`services/api.js`)**: Axios client configured with a request interceptor to auto-inject `Bearer` tokens, and a response interceptor to redirect an expired token (401) to login.
- **UI & Views**: Formatted via Tailwind CSS. Provides separate views based on scopes (`DonHangView.vue`, `QuetMaView.vue`, `TaoDonHangView.vue`, etc.).

## 3. Core Workflows & Logic

### A. Order Creation Workflow
1. Client submits address data (sender/receiver).
2. The backend controller auto-geocodes the address string into `lat`/`lng` via `vietmap.service.js`.
3. Distances & fees may be calculated.
4. An ID is generated via `generateMaVanDon` and inserted into the MySQL `don_hang` table.

### B. QR Code Scanning Workflow
1. A user (Shipper/Warehouse/Admin) scans the shipment QR/barcode.
2. The POST request is sent to `/api/quet-ma`.
3. Backend records a new `lich_su_quet` (tracking milestone) noting the exact staff ID, role, and timezone.
4. The system updates `don_hang.trang_thai` (e.g. from `CHO_LAY` to `DANG_GIAO`).

### C. Data Access & Role Filtering
- Backend controllers append SQL constraints based on `req.user.ma_vai_tro`. By doing so:
  - An **Admin/Manager** can see everything.
  - A **Shipper** only sees orders they interacted with (`quet_boi_nv_id`).
  - A **Warehouse** employee only sees orders pointing to their hub (`buu_cuc_dich_id`).
  - A **Customer** only sees shipments linked to their `khach_hang_id`.

## 4. Development Commands & Environment

### Working Independently
- **Backend**:
  - `cd postdb-backend`
  - `npm install`
  - `npm run dev` (Nodemon dev server on port 3000)
- **Frontend**:
  - `cd postdb-frontend`
  - `npm install`
  - `npm run dev` (Vite dev server on port 5173, automatically proxies `/api` calls to localhost:3000).

### Expected Environment Variables (Backend `.env`)
```env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=postdb
JWT_SECRET=secret_key
VIETMAP_API_KEY=your_actual_vietmap_key
```

## 5. Development Guidelines for Future AI Agents
- Always check `.env` variables before running maps services. Validate missing properties.
- When creating new frontend API endpoints, append them into `services/api.js` using appropriate exported group consts (`donHangApi`, `quetMaApi`, etc.).
- When adding backend operations, maintain the `asyncHandler` pattern internally inside controllers to auto-trap errors.
- Always validate Geocoordinates against ranges (Lat: -90:90, Lng: -180:180).
