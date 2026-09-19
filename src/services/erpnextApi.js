/**
 * ERPNext API Client — Phase 2
 * Thay thế localStorage mock (api.js) khi ERPNext sẵn sàng.
 *
 * Cấu hình: điền API_KEY và API_SECRET từ ERPNext
 * ERPNext → Settings → My Account → API Access → Generate Keys
 */

// ─── CONFIG ──────────────────────────────────────────────────────────────────

import { BASE_METHOD as BASE, erpHeaders as headers } from './erpnextConfig';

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
  confirmedAt:     'confirmed_at',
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
  'checkin_time', 'checkout_time', 'confirmed_at',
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
const STRIP_FIELDS = new Set(['totalKm', 'total_km', 'confirmedAt', 'confirmed_at']);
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

  // Send email notification via ERPNext (uses server's configured email account)
  sendEmail: ({ recipients, subject, message }) =>
    callMethod('send_email_notification', {}, {
      recipients: Array.isArray(recipients) ? recipients.join(',') : recipients,
      subject,
      message,
    }, 'POST'),
};
