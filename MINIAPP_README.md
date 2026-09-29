# Zalo Mini App — Vehicle Management TIQN
## Tài liệu kỹ thuật phát triển

> **Nguồn chân lý phía server:** `API_CONTRACT.md` (hợp đồng giao diện, endpoint, trạng thái, quyết định đã chốt).
> **Kiến trúc server:** `ERPNEXT_README.md` (cài đặt, bẫy, business rules).
> File này chỉ ghi những thứ **thuộc về Mini App** — cấu trúc code, luồng UI, convention.

---

## 1. Stack & Tooling

| Thành phần | Công nghệ |
|---|---|
| Framework | Zalo Mini App SDK (`zmp-ui`, `zmp-sdk`) |
| Bundler | Vite + `zmp-vite-plugin` |
| UI | React (JSX), inline styles — không dùng Tailwind hay CSS Modules |
| HTTP | `fetch` — tất cả qua `src/services/erpnextApi.js` |
| State | `useState` / `useEffect` — không có Redux hay Zustand |
| Routing | `ZMPRouter` + `AnimationRoutes` từ `zmp-ui` |
| Cache | `nativeStorage` (Zalo SDK) — wrap bởi `src/utils/cache.js` |
| Màn hình | Dev: VSCode Zalo Mini App extension (simulator) |
| Build output | `www/` — build bằng `npm run build` hoặc `zmp build` |

**Không dùng:**
- TypeScript (JSX thuần)
- CSS Modules / Tailwind (inline style trực tiếp)
- Global state manager

---

## 2. Cấu trúc thư mục

```
src/
├── app.js                  # Root — đăng ký routes, render App
├── css/
│   ├── app.scss            # Global styles, force light mode
│   └── tailwind.scss       # (legacy, không dùng thực sự)
├── constants/
│   ├── color.js            # COLORS object — màu sắc dùng chung
│   ├── vehicles.js         # VEHICLES[], DRIVERS[], VEHICLE_STATUS_CONFIG, VEHICLE_IMAGE_MAP
│   ├── tripStatus.js       # TRIP_STATUS, REQUEST_STATUS enums + config màu
│   └── fixedTrips.js       # Cấu hình chuyến cố định (tuyến, giờ)
├── services/
│   ├── erpnextConfig.js    # ERP_URL, BASE_METHOD, erpHeaders()
│   ├── erpnextApi.js       # HTTP client — toErpNext(), fromErpNext(), api.*
│   ├── tripService.js      # Business logic layer dùng bởi pages
│   └── authService.js      # Login/logout/getCurrentUser, getDriverList
├── hooks/
│   └── useZaloId.js        # Hook lấy Zalo User ID từ authService
├── utils/
│   ├── cache.js            # withCache(), getCache(), setCache(), removeCache() — wrap nativeStorage
│   ├── imageUtils.js       # compressImage(), uploadImageToErpNext()
│   └── vehicleLookup.js    # findVehicle(), findDriver(), getVehicleDisplay(), getDriverDisplay()
├── components/
│   ├── layout.jsx          # Router — đăng ký tất cả routes
│   ├── AppHeader.jsx       # Header chung (gradient + back button)
│   ├── TripCard.jsx        # Card chuyến xe (có nút chat tài xế)
│   ├── RequestCard.jsx     # Card yêu cầu
│   ├── ChatButton.jsx      # Nút mở chat Zalo (dùng openChat + id_by_oa)
│   ├── StatusBadge.jsx     # Badge màu theo status
│   ├── ReportsTab.jsx      # Tab báo cáo nhúng trong dispatcher Dashboard
│   ├── Skeleton.jsx        # SkeletonList — loading placeholder
│   ├── EmptyState.jsx      # Empty state component
│   └── PullToRefresh.jsx   # Kéo để refresh
└── pages/
    ├── index.jsx           # Auto-login qua Zalo SDK → route theo role
    ├── dispatcher/         # Màn hình điều hành (cam đậm)
    │   ├── Dashboard.jsx   # Dashboard chính (tabs: Chuyến, Yêu cầu, Xe, Báo cáo)
    │   ├── TripList.jsx
    │   ├── TripDetail.jsx
    │   ├── TripForm.jsx    # Tạo / sửa chuyến + ghép yêu cầu
    │   ├── PendingRequests.jsx
    │   ├── RequestDetail.jsx
    │   ├── VehicleStatus.jsx   # Quản lý trạng thái xe (route tồn tại, chưa có navigation)
    │   └── Reports.jsx     # Báo cáo standalone (full page)
    ├── driver/             # Màn hình tài xế (teal đậm)
    │   ├── DriverDashboard.jsx
    │   ├── DriverHistory.jsx   # Lịch sử chuyến của tài xế
    │   ├── TripDetail.jsx
    │   ├── Checkin.jsx
    │   └── Checkout.jsx
    └── requester/          # Màn hình nhân viên (xanh dương)
        ├── Dashboard.jsx
        ├── MyRequests.jsx
        ├── RequestDetail.jsx
        └── RequestForm.jsx
```

**Đã xoá** (so với phiên bản cũ):
- `src/pages/manager/` — role manager không còn dùng
- `src/pages/notifications/` — notification ngoài app (ZNS) chưa bật
- `src/services/notificationService.js` — thay bằng ZNS phía server (Phase 2)
- `src/utils/exportUtils.js` — Excel do server tạo, không cần client-side
- `src/utils/dateUtils.js`, `formatUtils.js` — gộp vào component
- `src/components/VehicleSelect.jsx`, `LoadingSpinner.jsx` — thay bằng inline code / Skeleton

---

## 3. Routing

Routes đăng ký trong `src/components/layout.jsx`:

| Path | Component | Role |
|---|---|---|
| `/` | `index.jsx` | Auto-login qua Zalo SDK |
| `/dispatcher` | `dispatcher/Dashboard` | Dispatcher |
| `/dispatcher/trips` | `dispatcher/TripList` | |
| `/dispatcher/trip/create` | `dispatcher/TripForm` | |
| `/dispatcher/trip/:id` | `dispatcher/TripDetail` | |
| `/dispatcher/trip/:id/edit` | `dispatcher/TripForm` | |
| `/dispatcher/requests` | `dispatcher/PendingRequests` | |
| `/dispatcher/request/:id` | `dispatcher/RequestDetail` | |
| `/dispatcher/vehicles` | `dispatcher/VehicleStatus` | ⚠ route tồn tại, chưa có nút navigate |
| `/dispatcher/reports` | `dispatcher/Reports` | |
| `/driver` | `driver/DriverDashboard` | Driver |
| `/driver/history` | `driver/DriverHistory` | |
| `/driver/trip/:id` | `driver/TripDetail` | |
| `/driver/checkin/:id` | `driver/Checkin` | |
| `/driver/checkout/:id` | `driver/Checkout` | |
| `/requester` | `requester/Dashboard` | Requester |
| `/requester/request` | `requester/RequestForm` (tạo mới) | |
| `/requester/history` | `requester/MyRequests` | |
| `/requester/request/:id` | `requester/RequestDetail` | |
| `/requester/request/:id/edit` | `requester/RequestForm` (sửa) | |

---

## 4. API Layer

### 4.1 Config (`erpnextConfig.js`)

```js
ERP_URL   = 'https://erp.tiqn.com.vn:8888'
BASE_METHOD = ERP_URL + '/api/method/customize_erpnext.api.vehicle_management'
erpHeaders() // → { Authorization: 'token KEY:SECRET', Content-Type: 'application/json' }
```

⚠️ `API_KEY` và `API_SECRET` **không commit vào repo** — đặt trong `erpnextConfig.js` local.
User miniapp: `miniapp@tiqn.com.vn` — chỉ có role `Vehicle Manager`.

### 4.2 Field name mapping (`erpnextApi.js`)

ERPNext dùng `snake_case`, Mini App dùng `camelCase`. Toàn bộ conversion qua:

- `toErpNext(obj)` — gửi lên server: camelCase → snake_case + strip derived fields
- `fromErpNext(obj)` — nhận về: snake_case → camelCase + restore GPS objects

⚠️ **`fromErpNext()` chạy ĐỆ QUY** — convert tất cả nested objects/arrays. Nghĩa là `summary.vehicles` array cũng bị convert: `name→id`, `vehicle→vehicleId`, `license_plate→licensePlate`. Code phải dùng **tên đã convert** khi truy cập field.

**Derived fields bị strip trước khi gửi:** `totalKm`, `total_km`, `confirmedAt`, `confirmed_at`
(server tự tính, gửi lên bị từ chối)

**CAMEL_TO_SNAKE map quan trọng:**

| Mini App | ERPNext |
|---|---|
| `id` | `name` |
| `vehicleId` | `vehicle` |
| `driverId` | `driver` |
| `date` | `trip_date` |
| `departTime` | `depart_time` |
| `kmStart` / `kmEnd` | `km_start` / `km_end` |
| `checkinTime` / `checkoutTime` | `checkin_time` / `checkout_time` |
| `driverZaloIdByOa` | `driver_zalo_id_by_oa` |
| `driverPhone` | `driver_phone` |
| `licensePlate` | `license_plate` |

### 4.3 HTTP 429 handling

`callMethod()` xử lý HTTP 429 (rate limit) — trả `{ success: false, error: "Quá nhiều yêu cầu..." }`.
Endpoint có rate limit: `verify_driver_login`, `decode_phone_token`, `download_trip_report_excel`.

### 4.4 Cache (`src/utils/cache.js`)

Dùng `nativeStorage` (Zalo SDK) để cache API response, giảm tải server:

| Hàm | TTL | Cache key |
|-----|-----|-----------|
| `api.getDispatcherZaloId()` | 1 giờ | `c_dispatcher_id` |
| `api.getZaloRoleMap()` | 10 phút | `c_role_map` |
| `api.getDriverZaloId(ref)` | 1 giờ | `c_drv_zalo_${ref}` |
| `api.getUserByZaloId(id)` | 5 phút | `c_user_${id}` |
| `vehicleService.getVehicles()` | 30 phút | `c_vehicles` |
| `vehicleService.getVehicleStatus()` | 2 phút | `c_vehicle_status` |
| `authService.getDriverList()` | 30 phút | `c_driver_list` |

**Không cache** (data realtime): `getTodayTripsByDriver`, `getTripById`, `requestService.*`, `getTripReport`.

**Invalidation:** Sau `updateZaloRoleMap()` hoặc followOA → `removeCache('c_role_map')`, `removeCache('c_dispatcher_id')`.

### 4.5 `tripService.js` — service layer

Pages **không gọi `api.*` trực tiếp** mà qua `tripService` / `requestService` / `vehicleService`.
Lý do: business fallback logic (ERPNext thất bại → dùng localStorage mock), sorting, enrichment.

```js
tripService.getTodayTrips()          // → Trip[]
tripService.getTripById(id)          // → Trip | null
tripService.getTodayStats()          // → { total, inProgress, completed, pending }
tripService.getTripReport(from, to, vehicle?) // → { trips, summary }
tripService.cancelTrip(id, reason)
tripService.combineRequestsToTrip(payload)

requestService.getRequests(status?)  // → Request[]
requestService.getMyRequests(empId)  // → Request[]
requestService.submitRequest(payload)

vehicleService.getVehicleStatus()    // → Vehicle[] với status real-time
vehicleService.getVehicles()         // → Vehicle[] (cho dropdown)
```

---

## 5. Authentication

### Luồng login (tự động qua Zalo SDK)

```
index.jsx → Zalo getUserInfo() → lấy zaloId, zaloName, idByOA
  → api.getUserByZaloId(zaloId)
    ├── Chưa có record → api.createZaloRoleMap(zaloId, zaloName)
    ├── Chưa có phone trên server → authorize() + getPhoneNumber() + decodePhoneToken()
    ├── Cập nhật display_name, phone, id_by_oa nếu thay đổi
    └── authService.loginFromZaloRoleMap(roleData, zaloId)
        → navigate theo role: /requester | /driver | /dispatcher

  Nếu chưa follow OA → hiện Sheet hỏi "Quan tâm" OA trước khi vào dashboard
```

**Không còn** màn hình chọn role thủ công — role do server quyết định qua `TIQN Zalo Role Map`.

### User object (lưu localStorage key `vehicle_mgmt_auth`)

```js
// Driver
{ role: 'driver', name: 'Mr. Long', driverId: 'Mr. Long',
  vehicleId: 'TIQN-VEH-002', phone: '0905...', zaloUserId: '123...',
  idByOA: '456...', loginTime: ISO_string }

// Requester
{ role: 'requester', name: 'Nguyễn Văn A', phone: '0962...', zaloUserId: '789...',
  idByOA: '012...', loginTime: ISO_string }

// Dispatcher
{ role: 'dispatcher', name: 'Nguyễn Sơn', phone: '0935...', zaloUserId: 'abc...',
  idByOA: 'def...', loginTime: ISO_string }
```

⚠️ `driverId` giờ là **tên hiển thị** (`Mr. Long`), không còn `TIQN-DRV-001`. Xem mục "Docname tài xế đã đổi" trong `API_CONTRACT.md`.

---

## 6. Header & Theme

### AppHeader props

```jsx
<AppHeader
  gradient="linear-gradient(135deg, #E65100, #FF8800)"  // background
  title="Tên người dùng"
  subtitle="Vai trò"      // optional — hiện nhỏ phía trên title
  onBack={() => navigate(-1)}  // optional — hiện nút ←
>
  {/* children hiện bên dưới title row — dùng cho mini stats của driver */}
</AppHeader>
```

**Không còn props:** `homeUrl`, `onBell`, `unreadCount`, `rightContent` — đã xóa vì overlap với Zalo native buttons (góc trên phải).

### Màu theo role

| Role | Gradient | Constant |
|---|---|---|
| Dispatcher | `#E65100 → #FF8800` (cam đậm) | `COLORS.HEADER_GRADIENT` |
| Driver | `#00695C → #00897B` (teal đậm) | |
| Requester | `#0068FF → #0099FF` (xanh dương) | |
| Reports | `#7B1FA2 → #9C27B0` (tím) | `COLORS.PURPLE` |

### Safe area (notch)

AppHeader dùng `paddingTop: calc(env(safe-area-inset-top, 0px) + 12px)` — màu gradient fill vào status bar, nội dung đẩy xuống dưới notch.

### Light mode

`src/css/app.scss` ép `color-scheme: light` trên `:root`, `html`, `body` và `.zaui-page` — Mini App luôn hiển thị light theme bất kể device setting.

---

## 7. Status & màu sắc

### Trip status

| Status | Màu | Nhãn |
|---|---|---|
| `scheduled` | `#FF8800` | Đã xếp |
| `confirmed` | `#0068FF` | Đã xác nhận |
| `in_progress` | `#00C851` | Đang chạy |
| `completed` | `#9E9E9E` | Hoàn thành |
| `cancelled` | `#FF4444` | Đã hủy |

### Request status

| Status | Màu | Nhãn |
|---|---|---|
| `pending` | `#FFA500` | Chờ duyệt |
| `approved` | `#0068FF` | Đã duyệt |
| `assigned` | `#00C851` | Đã xếp xe |
| `rejected` | `#FF4444` | Từ chối |
| `cancelled` | `#9E9E9E` | Đã hủy |

`cancelled` = người yêu cầu tự hủy; `rejected` = điều hành từ chối — **hai trạng thái riêng**.

### Vehicle status

| Status | Màu | Nhãn |
|---|---|---|
| `available` | `#00C851` | Đang đỗ |
| `in_trip` / `in_progress` | `#FF8800` | Đang chạy |
| `maintenance` | `#9E9E9E` | Bảo trì |
| `broken` | `#FF4444` | Hỏng hóc |
| *(available + có trip scheduled)* | `#0068FF` | Đã xếp chuyến |

---

## 8. Business logic quan trọng

### Zalo ID — `id_by_oa` vs `zalo_user_id`

🔴 **`openChat()` yêu cầu `id_by_oa`** (OA-scoped), **KHÔNG PHẢI `zalo_user_id`** (app-scoped).

| Field | Là gì | Dùng cho openChat? |
|---|---|---|
| `zalo_user_id` (`getUserInfo().id`) | app-scoped ID | **KHÔNG** |
| `id_by_oa` (`getUserInfo().idByOA`) | OA-scoped ID | **CÓ** |

Mini App **chỉ hiện nút chat khi có `id_by_oa`** — không fallback về `zalo_user_id`.
`dispatcher_zalo_id` từ server cũng trả `id_by_oa`, trả `null` nếu chưa có.

### KM — quy tắc kinh doanh cốt lõi

TIQN trả tiền theo `total_km = km_end - km_start` của từng chuyến.
- **Hụt KM** (km_start > km_end chuyến trước) = đối tác chạy việc riêng → **vô hại, không báo lỗi**
- **Đè KM** (km_start < km_end chuyến trước) = tính tiền 2 lần → **server chặn trong cùng ngày**

Mini App chỉ hiển thị, không validate KM phía client.

### Auto-fill KM khi check-in

`Checkin.jsx` gọi `tripService.getLastCompletedTripByVehicle(vehicleId)` → tự điền `kmStart` từ `kmEnd` chuyến trước (nếu có). Hiển thị badge "Tự động điền".

### Blocking trip check

Trước khi check-in, kiểm tra tài xế có chuyến `in_progress` khác không.
→ Nếu có: hiện cảnh báo, không cho bắt đầu.

### combine_requests_to_trip

- Server endpoint nhận `request_names` (array ERPNext docname), **không phải** `request_ids`.
- 🔴 **KHÔNG gửi `passengers`** khi ghép yêu cầu — server suy từ `request_names`. Gửi passengers riêng sẽ cắt đứt liên kết yêu cầu ↔ hành khách.
- Chỉ gửi `passengers` khi tạo/sửa chuyến thủ công (không ghép yêu cầu).

### Dispatcher KPI — "Đang chạy"

Đếm từ **vehicle status** (`v.status === 'in_trip'`), không từ `get_today_stats.in_progress` vì trip có thể bắt đầu từ hôm qua (cross-midnight).

### Dashboard xe — hành vi click

- Xe **đã xếp chuyến** hoặc **đang chạy** → navigate tới `/dispatcher/trip/:id`
- Xe **rảnh** (không có chuyến) → không làm gì (bỏ qua click)

### Phone number

- `index.jsx` gọi Zalo SDK `authorize()` + `getPhoneNumber()` trực tiếp — **không** hiện custom Sheet trước (Zalo SDK đã hiện dialog native).
- Token gửi lên server qua `api.decodePhoneToken(token, accessToken, zaloUserId)` — server lưu trực tiếp vào `TIQN Zalo Role Map.phone`.
- Ưu tiên dùng `phone_local` (0905...) thay vì `phone` (+84-905...) — khớp với format trong `TIQN Driver.phone`.

---

## 9. Báo cáo & Excel Export

### Biểu đồ KM theo xe

Ưu tiên `summary.vehicles` (array, có biển số, sắp giảm dần theo km).
Fallback về `summary.kmByVehicle` (object `{tên: km}`) nếu server cũ.

⚠️ Vì `fromErpNext()` đệ quy: `name→id`, `vehicle→vehicleId`, `license_plate→licensePlate`.
Code dùng `v.id` (tên xe hiển thị), `v.vehicleId` (docname), `v.licensePlate` (biển số).

### Excel export

Server tạo file `.xlsx` bằng `openpyxl`, trả URL.

```
Mini App → api.downloadTripReportExcel(startDate, endDate, vehicle?)
        ← { url, absolute_url, filename, row_count, expires_in_minutes }

Mini App → openWebview({ url: absolute_url })  // mở webview để tải file
        → openSnackbar('✅ Đã tải file Excel, kiểm tra file trong mục Download của thiết bị')
```

🔴 **Dùng `absolute_url`**, không dùng `url` (tương đối, sẽ 404 trong webview Zalo).

---

## 10. Conventions & Rules

### Không làm

- **Không** commit `API_KEY` / `API_SECRET` vào repo
- **Không** dùng `[class*="zaui-"]` CSS selector — quá rộng, gây side effect trong Zalo WebView
- **Không** đặt icon/button ở góc phải header — Zalo Mini App đặt native "..." và "X" buttons ở đó
- **Không** dùng `v.image` làm primary source — file ERPNext cần auth
- **Không** gửi `totalKm`, `confirmedAt` lên server — server tính, sẽ bị từ chối
- **Không** dùng `zalo_user_id` cho `openChat()` — phải dùng `id_by_oa`
- **Không** gửi `passengers` khi dùng `combine_requests_to_trip` — server suy từ `request_names`
- **Không** hiện custom permission dialog trước khi gọi `authorize()` — Zalo SDK đã hiện dialog native

### Luôn làm

- **Luôn** dùng `Array.isArray(x) ? x : []` trước khi `.map()` / `.forEach()` trên API response
- **Luôn** dùng optional chaining `?.` khi access nested fields từ API
- **Luôn** dùng `parseFloat()` trước khi cộng trừ KM (server có thể trả string)
- **Luôn** test ở simulator VSCode trước khi build real APK
- **Luôn** nhớ `fromErpNext()` chạy đệ quy — nested objects cũng bị convert field names

### Naming

- Files: `PascalCase.jsx` cho components và pages
- Biến: `camelCase` — Mini App convention, không dùng snake_case
- API response đã được `fromErpNext()` convert về camelCase trước khi vào state

---

## 11. Quy trình build & deploy

```bash
# Dev (simulator)
npm run dev    # hoặc: zmp start

# Build
npm run build  # output → www/

# Upload lên Zalo Mini App console
# (thủ công qua portal hoặc zmp deploy nếu đã config)
```

`vite.config.js`: `root: './src'`, `base: ''`, `assetsInlineLimit: 0` (không inline ảnh)

---

## 12. Images & Static Assets

```
www/vehicles/bus1.jpg   # Bus 1
www/vehicles/bus2.jpg   # Bus 2
www/vehicles/kia.jpg    # Kia
```

Map trong `src/constants/vehicles.js`: `VEHICLE_IMAGE_MAP[vehicleName] → path`.

**Ưu tiên ảnh:** `VEHICLE_IMAGE_MAP[vName] || v.image` — local image trước, ERPNext image sau.
Lý do: ERPNext lưu private files yêu cầu auth token → không load được từ Mini App.

---

## 13. Known limitations & Việc còn treo

| Hạng mục | Trạng thái | Ghi chú |
|---|---|---|
| `VehicleStatus.jsx` | Route tồn tại, không có navigation | Cần thêm nút vào Dashboard hoặc xoá |
| `zalo_app_vehicle_management_secret_key` | Chờ test thật | Cần test `getPhoneNumber()` thật một lượt |
| `TIQN Zalo Role Map` dispatcher | Chờ nhập liệu | Cần 1 record `role=dispatcher` + `id_by_oa` để nút chat hoạt động |
| `TIQN Driver.is_leader` | Chờ tick tay | Nếu không tick, không ai thấy tab Báo cáo trên driver |
| ZNS notifications | TẮT (`dry_run=True`) | `utils/zns.py` phía server — cần 3 khoá cấu hình |
| GPS | Phase 2 | `flattenGPS()` xóa GPS fields — chưa bật |
| Chuyến cũ `purpose = null` | Chờ backfill | Cột Mục đích trong Excel trống với dữ liệu tháng 9 cũ |

---

## 14. Tài liệu liên quan

| File | Nội dung |
|---|---|
| `API_CONTRACT.md` | Hợp đồng giao diện: endpoint, định dạng, trạng thái, quyết định đã chốt |
| `ERPNEXT_README.md` | Kiến trúc server, cài đặt, business rules, các bẫy đã vấp |
| `PHAN_HOI_MINIAPP_REPLY_260922.md` | Phản hồi Mini App → Server ngày 22/09/2026 |
