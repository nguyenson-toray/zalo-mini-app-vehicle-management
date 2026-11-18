/**
 * ERPNext API Client — Phase 2
 * Thay thế localStorage mock (api.js) khi ERPNext sẵn sàng.
 *
 * Cấu hình: điền API_KEY và API_SECRET từ ERPNext
 * ERPNext → Settings → My Account → API Access → Generate Keys
 */

// ─── CONFIG ──────────────────────────────────────────────────────────────────

import { ERP_URL, BASE_METHOD as BASE, erpHeaders as headers } from './erpnextConfig';
import { withCache } from '../utils/cache';

const HOUR = 60 * 60 * 1000;
const MIN = 60 * 1000;

// ─── FIELD NAME MAPPING ──────────────────────────────────────────────────────
// Zalo Mini App dùng camelCase, ERPNext dùng snake_case
// Một số field có tên khác hẳn (id → name, vehicleId → vehicle, v.v.)

const CAMEL_TO_SNAKE = {
  id:              'name',
  vehicleId:       'vehicle',
  driverId:        'driver',
  tripName:        'trip_name',
  tripType:        'trip_type',
  templateId:      'template_id',
  departTime:      'depart_time',
  fromLocation:    'from_location',
  toLocation:      'to_location',
  dispatcherNote:  'dispatcher_note',
  routeChanged:    'route_changed',
  kmStart:         'km_start',
  kmEnd:           'km_end',
  kmStartPhoto:    'km_start_photo',
  kmEndPhoto:      'km_end_photo',
  additionalCost:  'additional_cost',
  checkinNotes:    'checkin_notes',
  checkoutNotes:   'checkout_notes',
  checkinTime:     'checkin_time',
  checkoutTime:    'checkout_time',
  cancelledReason: 'cancelled_reason',
  employeeName:    'employee_name',
  employeeId:      'employee_id_display',
  zaloUserId:      'zalo_user_id',
  requestTime:     'request_time',
  submitTime:      'submit_time',
  rejectionReason: 'rejection_reason',
  assignedTripId:  'assigned_trip',
  passengerCount:  'passenger_count',
  createdAt:       'creation',
  date:            'trip_date',   // Mini App canonical: date → ERPNext: trip_date
  returnTime:      'return_time',
  isActive:        'is_active',
  // Display name fields (ERPNext trả về kèm khi fetch linked docs)
  vehicleName:     'vehicle_name',
  driverName:      'driver_name',
  licensePlate:    'license_plate',
  driverPhone:     'driver_phone',
  driverZaloUserId: 'driver_zalo_user_id',
  driverZaloIdByOa: 'driver_zalo_id_by_oa',
  // Trip purpose (aggregated from requests)
  purpose:         'purpose',
  // Passenger child table fields
  passengerName:   'passenger_name',
  requestId:       'request_id',
};

const SNAKE_TO_CAMEL = Object.fromEntries(
  Object.entries(CAMEL_TO_SNAKE).map(([c, s]) => [s, c])
);

// Phase 1: Strip GPS fields entirely (Phase 2 feature)
// Phase 2: uncomment the lat/lng lines below
const flattenGPS = (obj) => {
  const result = { ...obj };
  // Always delete GPS keys (null or not) to prevent bad snake_case conversion
  delete result.startGPS;
  delete result.endGPS;
  // Phase 2: uncomment to send GPS to ERPNext
  // if (obj.startGPS) { result.start_gps_lat = obj.startGPS.lat; result.start_gps_lng = obj.startGPS.lng; }
  // if (obj.endGPS)   { result.end_gps_lat   = obj.endGPS.lat;   result.end_gps_lng   = obj.endGPS.lng;   }
  return result;
};

// Restore GPS objects from flat fields
const restoreGPS = (obj) => {
  const result = { ...obj };
  if (result.start_gps_lat != null) {
    result.startGPS = { lat: result.start_gps_lat, lng: result.start_gps_lng };
    delete result.start_gps_lat;
    delete result.start_gps_lng;
  }
  if (result.end_gps_lat != null) {
    result.endGPS = { lat: result.end_gps_lat, lng: result.end_gps_lng };
    delete result.end_gps_lat;
    delete result.end_gps_lng;
  }
  return result;
};

const toSnakeCase = (key) =>
  CAMEL_TO_SNAKE[key] || key.replace(/([A-Z])/g, '_$1').toLowerCase();

const toCamelCase = (key) =>
  SNAKE_TO_CAMEL[key] || key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

const convertToSnake = (obj) => {
  if (Array.isArray(obj)) return obj.map(convertToSnake);
  if (obj && typeof obj === 'object' && !(obj instanceof File)) {
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [toSnakeCase(k), convertToSnake(v)])
    );
  }
  return obj;
};

const convertToCamel = (obj) => {
  if (Array.isArray(obj)) return obj.map(convertToCamel);
  if (obj && typeof obj === 'object' && !(obj instanceof File)) {
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [toCamelCase(k), convertToCamel(v)])
    );
  }
  return obj;
};

// MySQL datetime: strip milliseconds and Z suffix → "YYYY-MM-DD HH:MM:SS"
const DATETIME_FIELDS = new Set([
  'checkin_time', 'checkout_time',
  'request_time', 'return_time', 'submit_time',
]);

const normalizeDatetimes = (obj) => {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
  const result = { ...obj };
  for (const key of Object.keys(result)) {
    if (DATETIME_FIELDS.has(key) && typeof result[key] === 'string') {
      // "2026-09-15T07:28:40.415Z" → "2026-09-15 07:28:40"
      result[key] = result[key].replace('T', ' ').replace(/\.\d+Z?$/, '').replace('Z', '');
    }
  }
  return result;
};

// Build local datetime string: "YYYY-MM-DD HH:MM:SS" (VN local time, no T/Z)
export const localNow = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

// Derived fields that must be stripped before sending to server
const STRIP_FIELDS = new Set(['totalKm', 'total_km']);
const stripDerived = (obj) => {
  const result = { ...obj };
  for (const f of STRIP_FIELDS) delete result[f];
  return result;
};

// Full conversion: camelCase object → strip derived → snake_case + flatten GPS + normalize datetimes
const toErpNext = (obj) => normalizeDatetimes(convertToSnake(flattenGPS(stripDerived({ ...obj }))));

// Full conversion: ERPNext response → camelCase + restore GPS
const fromErpNext = (obj) => {
  if (Array.isArray(obj)) return obj.map(fromErpNext);
  if (!obj || typeof obj !== 'object') return obj;
  const converted = restoreGPS(convertToCamel(obj));
  // passengers có thể là JSON string (nếu ERPNext lưu Long Text)
  if (converted.passengers && typeof converted.passengers === 'string') {
    try { converted.passengers = JSON.parse(converted.passengers); } catch { converted.passengers = []; }
  }
  // Nếu ERPNext trả passengers là child table array (list of dicts)
  if (Array.isArray(converted.passengers)) {
    converted.passengers = converted.passengers.map(p => ({
      requestId:     p.requestId || p.request_id || '',
      passengerName: p.passengerName || p.passenger_name || '',
      fromLocation:  p.fromLocation || p.from_location || '',
      order:         p.order || 1,
    }));
  }
  return converted;
};

// ─── HTTP HELPERS ─────────────────────────────────────────────────────────────

const callMethod = async (method, params = {}, body = null, httpMethod = 'GET') => {
  try {
    const url = new URL(`${BASE}.${method}`);
    if (httpMethod === 'GET') {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) url.searchParams.set(k, v);
      });
    }

    const options = { method: httpMethod, headers: headers() };
    if (body && httpMethod !== 'GET') {
      options.body = JSON.stringify(body);
    }

    const res = await fetch(url.toString(), options);
    const json = await res.json();

    if (res.status === 429) {
      const retryAfter = parseInt(res.headers.get('Retry-After')) || 60;
      return { success: false, error: `Quá nhiều yêu cầu`, rateLimited: true, retryAfter };
    }

    if (res.status === 403) {
      // NV bị chặn giữa phiên: create_request / get_my_requests trả 403
      let blockedMsg = '';
      try {
        const serverMsgs = json._server_messages ? JSON.parse(json._server_messages) : [];
        blockedMsg = serverMsgs.map(m => { try { return JSON.parse(m).message; } catch { return m; } }).join(' ');
      } catch { blockedMsg = json.exception || json.message || ''; }
      return { success: false, error: blockedMsg || 'Không có quyền truy cập', blocked: true, message: blockedMsg };
    }

    if (!res.ok) {
      console.error(`[erpnextApi] ${method} failed:`, json);
      return { success: false, error: json.exception || json.message || 'API error' };
    }

    return { success: true, data: fromErpNext(json.message) };
  } catch (err) {
    console.error(`[erpnextApi] ${method} error:`, err);
    return { success: false, error: err.message || 'Network error' };
  }
};

// ─── ENDPOINT → METHOD MAPPING ────────────────────────────────────────────────
// Maps the same endpoint pattern as api.js → ERPNext whitelist methods

const parseEndpoint = (endpoint) => {
  const tripId  = endpoint.match(/^\/trips\/(.+)$/)?.[1];
  const reqId   = endpoint.match(/^\/requests\/(.+)$/)?.[1];
  const vehId   = endpoint.match(/^\/vehicles\/(.+)$/)?.[1];
  return { tripId, reqId, vehId };
};

// ─── PUBLIC API (same interface as api.js) ────────────────────────────────────

export const api = {
  get: async (endpoint) => {
    const { tripId, reqId, vehId } = parseEndpoint(endpoint);

    if (tripId)           return callMethod('get_trip',      { name: tripId });
    if (endpoint === '/trips')    return callMethod('get_trips');
    if (reqId)            return callMethod('get_request',   { name: reqId });
    if (endpoint === '/requests') return callMethod('get_requests');
    if (vehId)            return callMethod('get_vehicle',   { name: vehId });
    if (endpoint === '/vehicles') return callMethod('get_vehicles');

    return { success: false, error: `Unknown GET endpoint: ${endpoint}` };
  },

  post: async (endpoint, body) => {
    const payload = toErpNext(body);

    if (endpoint === '/trips')    return callMethod('create_trip',    {}, payload, 'POST');
    if (endpoint === '/requests') return callMethod('create_request', {}, payload, 'POST');

    return { success: false, error: `Unknown POST endpoint: ${endpoint}` };
  },

  put: async (endpoint, body) => {
    const { tripId, reqId, vehId } = parseEndpoint(endpoint);
    const payload = toErpNext(body);

    if (tripId) return callMethod('update_trip',    {}, { name: tripId, ...payload }, 'POST');
    if (reqId)  return callMethod('update_request', {}, { name: reqId,  ...payload }, 'POST');
    if (vehId)  return callMethod('update_vehicle', {}, { name: vehId,  ...payload }, 'POST');

    return { success: false, error: `Unknown PUT endpoint: ${endpoint}` };
  },

  // Dedicated server methods
  getTodayTripsByDriver: (driverName, date) =>
    callMethod('get_today_trips_by_driver', { driver_name: driverName, ...(date ? { date } : {}) }),

  getLastCompletedTripByVehicle: (vehicle, date) =>
    callMethod('get_last_completed_trip_by_vehicle', { vehicle, ...(date ? { date } : {}) }),

  getTodayStats: (date) =>
    callMethod('get_today_stats', date ? { date } : {}),

  cancelTrip: (name, cancelledReason) =>
    callMethod('cancel_trip', {}, { name, cancelled_reason: cancelledReason || '' }, 'POST'),

  updateTripRoute: (name, fromLocation, toLocation, dispatcherNote) =>
    callMethod('update_trip_route', {}, { name, from_location: fromLocation, to_location: toLocation, dispatcher_note: dispatcherNote || '' }, 'POST'),

  acknowledgeRouteChange: (name) =>
    callMethod('acknowledge_route_change', {}, { name }, 'POST'),

  combineRequestsToTrip: (payload) =>
    callMethod('combine_requests_to_trip', {}, toErpNext(payload), 'POST'),

  getTripReport: (startDate, endDate, vehicle, driver) =>
    callMethod('get_trip_report', {
      start_date: startDate, end_date: endDate,
      ...(vehicle ? { vehicle } : {}),
      ...(driver  ? { driver }  : {}),
    }),

  // Server tạo file Excel → trả về { url, filename }
  // Mini App mở bằng window.open(ERP_URL + url)
  downloadTripReportExcel: (startDate, endDate, vehicle, driver) =>
    callMethod('download_trip_report_excel', {
      start_date: startDate, end_date: endDate,
      ...(vehicle ? { vehicle } : {}),
      ...(driver  ? { driver }  : {}),
    }),

  // Phase 1: lọc theo employee_id (requester không có Zalo ID)
  // Phase 2: đổi sang get_my_requests với zalo_user_id khi đã tích hợp Zalo auth
  getMyRequests: (employeeId) =>
    callMethod('get_requests', { employee_id: employeeId }),

  getRequests: (status) =>
    callMethod('get_requests', status ? { status } : {}),

  // Custom API: get_user_by_zalo_id (không dùng REST để tránh Error Log khi chưa map)
  getUserByZaloId: (zaloId) => {
    if (!zaloId) return Promise.resolve(null);
    return withCache(`c_user_${zaloId}`, 5 * MIN, async () => {
      const res = await callMethod('get_user_by_zalo_id', { zalo_user_id: zaloId });
      return res.success && res.data ? res.data : null;
    });
  },

  // Frappe REST: POST /api/resource/TIQN Zalo Role Map
  createZaloRoleMap: async (zaloId, displayName) => {
    try {
      const url = `${ERP_URL}/api/resource/TIQN Zalo Role Map`;
      const res = await fetch(url, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          name: zaloId,
          zalo_user_id: zaloId,
          display_name: displayName || '',
          full_name: displayName || '',
        }),
      });
      const json = await res.json();
      return res.ok;
    } catch (err) {
      console.warn('createZaloRoleMap error:', err);
      return false;
    }
  },

  // Frappe REST: PUT /api/resource/TIQN Zalo Role Map/:zaloId
  updateZaloRoleMap: async (zaloId, fields) => {
    try {
      const url = `${ERP_URL}/api/resource/TIQN Zalo Role Map/${zaloId}`;
      const res = await fetch(url, {
        method: 'PUT',
        headers: headers(),
        body: JSON.stringify(fields),
      });
      const json = await res.json();
      return res.ok;
    } catch (err) {
      console.warn('updateZaloRoleMap error:', err);
      return false;
    }
  },

  // Gửi phone token + accessToken lên server để decode SĐT
  // Server gọi https://graph.zalo.me/v2.0/me/info với secret_key
  // POST decode_phone_token — truyền zalo_user_id để server lưu phone trực tiếp
  decodePhoneToken: async (phoneToken, accessToken, zaloUserId) => {
    try {
      const res = await callMethod('decode_phone_token', {}, {
        phone_token: phoneToken,
        access_token: typeof accessToken === 'string' ? accessToken : accessToken?.accessToken || accessToken?.token || accessToken,
        ...(zaloUserId ? { zalo_user_id: zaloUserId } : {}),
      }, 'POST');
      if (res.success && res.data?.phone_local) return res.data.phone_local;
      if (res.success && res.data?.phone) return res.data.phone;
      if (res.success && typeof res.data === 'string') return res.data;
      console.warn('[decodePhone] No phone in response:', res.data, res.error);
      return null;
    } catch (err) {
      console.warn('[decodePhone] Error:', err);
      return null;
    }
  },

  // Lấy tất cả Zalo Role Map records (dispatcher, driver, ...)
  getZaloRoleMap: () => withCache('c_role_map', 10 * MIN, async () => {
    try {
      const url = new URL(`${ERP_URL}/api/resource/TIQN Zalo Role Map`);
      url.searchParams.set('fields', '["name","zalo_user_id","id_by_oa","role","vehicle"]');
      url.searchParams.set('limit_page_length', '100');
      const res = await fetch(url.toString(), { headers: headers() });
      const text = await res.text();
      if (res.ok) {
        const allIds = [...text.matchAll(/"name"\s*:\s*"(\d+)"/g)].map(m => m[1]);
        const json = JSON.parse(text);
        if (json.data) {
          return json.data.map((item, i) => ({
            ...item,
            name: allIds[i] || (item.zalo_user_id ? String(item.zalo_user_id) : String(item.name)),
          }));
        }
      }
      return [];
    } catch (err) {
      console.warn('getZaloRoleMap error:', err);
      return [];
    }
  }),

  // Lấy id_by_oa của dispatcher — CHỈ trả id_by_oa, không fallback về zalo_user_id
  // (zalo_user_id là app-scoped, openChat không dùng được)
  getDispatcherZaloId: () => withCache('c_dispatcher_id', HOUR, async () => {
    try {
      const url = new URL(`${ERP_URL}/api/resource/TIQN Zalo Role Map`);
      url.searchParams.set('filters', '[["role","=","dispatcher"]]');
      url.searchParams.set('fields', '["id_by_oa"]');
      url.searchParams.set('limit_page_length', '1');
      const res = await fetch(url.toString(), { headers: headers() });
      const text = await res.text();
      if (res.ok) {
        const matchOA = text.match(/"id_by_oa"\s*:\s*"([^"]+)"/);
        if (matchOA) return matchOA[1];
      }
      return null;
    } catch (err) {
      console.warn('getDispatcherZaloId error:', err);
      return null;
    }
  }),

  // Lấy id_by_oa của tài xế — driverId giờ chính là Zalo user ID (docname của Role Map)
  getDriverZaloId: (driverId) => withCache(`c_drv_zalo_${driverId}`, HOUR, async () => {
    try {
      const url = new URL(`${ERP_URL}/api/resource/TIQN Zalo Role Map/${driverId}`);
      url.searchParams.set('fields', '["id_by_oa"]');
      const res = await fetch(url.toString(), { headers: headers() });
      const text = await res.text();
      if (res.ok) {
        const matchOA = text.match(/"id_by_oa"\s*:\s*"([^"]+)"/);
        if (matchOA) return matchOA[1];
      }
      return null;
    } catch (err) {
      console.warn('getDriverZaloId error:', err);
      return null;
    }
  }),

  // 🆕 sync_zalo_profile — đăng nhập bản mới (17/11/2026)
  // Trả: object user (like getUserByZaloId) | { blocked: true, reason, message } | null
  // Không cache — gọi 1 lần khi mở app, rate limit 30/giờ/zalo_user_id
  syncZaloProfile: async (accessToken, zaloUserId, phoneToken) => {
    const body = {
      access_token: typeof accessToken === 'string' ? accessToken : accessToken?.accessToken || accessToken?.token || accessToken,
      zalo_user_id: zaloUserId,
    };
    if (phoneToken) body.phone_token = phoneToken;
    const res = await callMethod('sync_zalo_profile', {}, body, 'POST');
    if (!res.success) return { _error: true, ...res };
    // res.data có thể là null (disabled), { blocked: true, ... }, hoặc object user đầy đủ
    return res.data;
  },

  // 🆕 get_config — link Chính sách / Điều khoản (17/11/2026)
  // Trả: { legal: { privacy_policy_url, terms_url, version } }
  getConfig: () => withCache('c_app_config', HOUR, async () => {
    const res = await callMethod('get_config');
    return res.success ? res.data : null;
  }),

};
