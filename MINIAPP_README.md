# Zalo Mini App — Vehicle Management TIQN
## Tài liệu kỹ thuật phát triển

> **Nguồn chân lý phía server:** `ERPNEXT_README.md` (kiến trúc, bẫy, business rules).  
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
| Routing | `useNavigate` từ `zmp-ui` |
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
│   ├── vehicles.js         # VEHICLES[], DRIVERS[], VEHICLE_STATUS_CONFIG
│   ├── tripStatus.js       # TRIP_STATUS, REQUEST_STATUS enums + config màu
│   └── routes.js           # (nếu có) danh sách locations cố định
├── services/
│   ├── erpnextConfig.js    # ERP_URL, BASE_METHOD, erpHeaders()
│   ├── erpnextApi.js       # HTTP client — toErpNext(), fromErpNext(), api.*
│   ├── tripService.js      # Business logic layer dùng bởi pages
│   ├── authService.js      # Login/logout/getCurrentUser
│   └── notificationService.js  # In-app notification (localStorage)
├── components/
│   ├── AppHeader.jsx       # Header chung (gradient + back button)
│   ├── TripCard.jsx        # Card chuyến xe
│   ├── RequestCard.jsx     # Card yêu cầu
│   └── StatusBadge.jsx     # Badge màu theo status
├── pages/
│   ├── index.jsx           # Login screen — chọn role → route
│   ├── dispatcher/         # Màn hình điều hành (cam đậm)
│   │   ├── Dashboard.jsx
│   │   ├── TripList.jsx
│   │   ├── TripDetail.jsx
│   │   ├── TripForm.jsx    # Tạo / sửa chuyến
│   │   ├── PendingRequests.jsx
│   │   ├── RequestDetail.jsx
│   │   ├── VehicleStatus.jsx
│   │   └── Reports.jsx
│   ├── driver/             # Màn hình tài xế (teal đậm)
│   │   ├── DriverDashboard.jsx
│   │   ├── TripDetail.jsx
│   │   ├── Checkin.jsx
│   │   └── Checkout.jsx
│   ├── requester/          # Màn hình nhân viên (xanh dương)
│   │   ├── Dashboard.jsx
│   │   ├── MyRequests.jsx
│   │   ├── RequestDetail.jsx
│   │   └── RequestForm.jsx
│   ├── manager/
│   │   └── ManagerDashboard.jsx
│   └── notifications/
│       └── NotificationList.jsx
└── utils/
    └── exportUtils.js      # (legacy client-side Excel — không còn dùng chính)
```

---

## 3. Routing

Routes đăng ký trong `src/app.js`:

| Path | Component | Role |
|---|---|---|
| `/` | `index.jsx` | Login — chọn role |
| `/dispatcher` | `dispatcher/Dashboard` | Dispatcher |
| `/dispatcher/trips` | `dispatcher/TripList` | |
| `/dispatcher/trip/:id` | `dispatcher/TripDetail` | |
| `/dispatcher/trip/create` | `dispatcher/TripForm` | |
| `/dispatcher/trip/edit/:id` | `dispatcher/TripForm` | |
| `/dispatcher/requests` | `dispatcher/PendingRequests` | |
| `/dispatcher/request/:id` | `dispatcher/RequestDetail` | |
| `/dispatcher/vehicles` | `dispatcher/VehicleStatus` | |
| `/dispatcher/reports` | `dispatcher/Reports` | |
| `/driver` | `driver/DriverDashboard` | Driver |
| `/driver/trip/:id` | `driver/TripDetail` | |
| `/driver/checkin/:id` | `driver/Checkin` | |
| `/driver/checkout/:id` | `driver/Checkout` | |
| `/requester` | `requester/Dashboard` | Requester |
| `/requester/requests` | `requester/MyRequests` | |
| `/requester/request/:id` | `requester/RequestDetail` | |
| `/requester/request/new` | `requester/RequestForm` | |
| `/notifications` | `notifications/NotificationList` | All roles |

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

### 4.3 `tripService.js` — service layer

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

### Luồng login

```
index.jsx → chọn role
  ├── Tài xế    → chọn tên (dropdown từ get_drivers) → nhập password → verify_driver_login
  ├── Nhân viên → nhập mã NV + họ tên → lưu localStorage (không cần server verify)
  └── Điều hành → nhập ERPNext username/password → POST /api/method/login
```

### User object (lưu localStorage key `vehicle_mgmt_auth`)

```js
// Driver
{ role: 'driver', name: 'Mr. Long', driverId: 'TIQN-DRV-001',
  vehicleId: 'TIQN-VEH-002', phone: '', loginTime: ISO_string }

// Requester
{ role: 'requester', employeeId: 'EMP001', name: 'Nguyễn Văn A', loginTime: ISO_string }

// Dispatcher
{ role: 'dispatcher', name: 'Nguyễn Sơn', erpUsername: 'admin@tiqn.com.vn', loginTime: ISO_string }
```

### Không có logout button
Người dùng dùng nút thoát mặc định của Zalo Mini App.  
`authService.logout()` tồn tại nhưng không gọi từ UI.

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

**Notification bell** nằm trong body của dashboard (bên dưới header), hiện dạng banner khi `unreadCount > 0`.

### Màu theo role

| Role | Gradient |
|---|---|
| Dispatcher | `#E65100 → #FF8800` (cam đậm) |
| Driver | `#00695C → #00897B` (teal đậm) |
| Requester | `#0068FF → #0099FF` (xanh dương) |
| Manager | `#1A237E → #283593` (navy) |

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

Server endpoint nhận `request_names` (array ERPNext docname), **không phải** `request_ids`.  
`tripService.combineRequestsToTrip` đã map đúng.

### Dispatcher KPI — "Đang chạy"

Đếm từ **vehicle status** (`v.status === 'in_trip'`), không từ `get_today_stats.in_progress` vì trip có thể bắt đầu từ hôm qua (cross-midnight).

---

## 9. Images & Static Assets

```
www/vehicles/bus1.jpg   # Bus 1
www/vehicles/bus2.jpg   # Bus 2
www/vehicles/kia.jpg    # Kia
```

Map trong `src/constants/vehicles.js`: `VEHICLE_IMAGE_MAP[vehicleName] → path`.

**Ưu tiên ảnh:** `VEHICLE_IMAGE_MAP[vName] || v.image` — local image trước, ERPNext image sau.  
Lý do: ERPNext lưu private files yêu cầu auth token → không load được từ Mini App.

---

## 10. Excel Export

**Hiện tại:** Server-generated (ERPNext tạo file `.xlsx` bằng `openpyxl`, trả URL).

Luồng:
```
Mini App → GET download_trip_report_excel?start_date=...&end_date=...
        ← { url: '/files/bao-cao-xe-....xlsx' }
Mini App → openDocument({ url: fullUrl, download: true })  // Zalo phone thật
         → catch → hiện URL + nút Copy  // VSCode simulator
```

`src/utils/exportUtils.js` vẫn tồn tại (client-side XLSX) nhưng không dùng trong Reports.jsx nữa.

---

## 11. Conventions & Rules

### Không làm

- **Không** commit `API_KEY` / `API_SECRET` vào repo
- **Không** dùng `[class*="zaui-"]` CSS selector — quá rộng, gây side effect trong Zalo WebView
- **Không** đặt icon/button ở góc phải header — Zalo Mini App đặt native "..." và "X" buttons ở đó
- **Không** dùng `v.image` làm primary source — file ERPNext cần auth
- **Không** gửi `totalKm`, `confirmedAt` lên server — server tính, sẽ bị từ chối

### Luôn làm

- **Luôn** dùng `Array.isArray(x) ? x : []` trước khi `.map()` / `.forEach()` trên API response
- **Luôn** dùng optional chaining `?.` khi access nested fields từ API
- **Luôn** dùng `parseFloat()` trước khi cộng trừ KM (server có thể trả string)
- **Luôn** test ở simulator VSCode trước khi build real APK

### Naming

- Files: `PascalCase.jsx` cho components và pages
- Biến: `camelCase` — Mini App convention, không dùng snake_case
- API response đã được `fromErpNext()` convert về camelCase trước khi vào state

---

## 12. Quy trình build & deploy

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

## 13. Known limitations & Phase 2 TODO

| Limitation | Ghi chú |
|---|---|
| Zalo User ID chưa dùng | `zaloUserId: null` trong payload — Phase 2 sẽ dùng `getUserInfo()` để định danh tự động |
| GPS chưa gửi lên server | `flattenGPS()` xóa GPS fields — Phase 2 uncomment |
| ZNS notifications | Server đã viết `zns.py` nhưng `dry_run=True`, chưa bật |
| `verify_driver_login` | Phase 1 tạm — Phase 2 chuyển sang Zalo ID, phải gỡ |
| `exportUtils.js` | Client-side Excel — legacy, có thể xóa sau khi server Excel ổn định |
| Notification service | `notificationService.js` dùng localStorage — Phase 2 dùng ZNS/Websocket |

---

## 14. Tài liệu liên quan

| File | Nội dung |
|---|---|
| `ERPNEXT_README.md` | Kiến trúc server, business rules, bẫy đã gặp |
| `ERPNEXT_SERVER_VEHICLE_PAGE_PROMPT.md` | Spec trang `/vehicle` cho ERPNext web (dispatcher ngồi máy tính) |
