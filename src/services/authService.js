/**
 * Auth Service — Phase 1
 *
 * Driver    : chọn tên từ danh sách TIQN Driver + nhập password → verify ERPNext
 * Requester : nhập mã NV + họ tên lần đầu → lưu localStorage
 * Manager   : đăng nhập bằng tài khoản ERPNext (username + password)
 *
 * Phase 2: Driver & Requester định danh qua Zalo ID + ZNS
 */

import { ERP_URL, BASE_METHOD, erpHeaders } from './erpnextConfig';
import { withCache } from '../utils/cache';

const AUTH_KEY      = 'vehicle_mgmt_auth';
const REQUESTER_KEY = 'vehicle_mgmt_requester'; // lưu thông tin requester đã nhập
const MANAGER_KEY   = 'vehicle_mgmt_manager';   // lưu email manager lần cuối

// ─── HELPERS ─────────────────────────────────────────────────────────────────

const erpCall = async (method, body = null, httpMethod = 'POST') => {
  try {
    const res = await fetch(`${BASE_METHOD}.${method}`, {
      method: httpMethod,
      headers: erpHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    if (res.ok) return { success: true, data: json.message };
    return { success: false, error: json.exception || json.message || 'API error' };
  } catch (err) {
    return { success: false, error: err.message || 'Network error' };
  }
};

// ─── PUBLIC API ───────────────────────────────────────────────────────────────

export const authService = {

  // ── Driver ────────────────────────────────────────────────────────────────

  /** Lấy danh sách tài xế từ server (get_drivers — shape không đổi) */
  getDriverList: () => withCache('c_driver_list', 30 * 60 * 1000, async () => {
    const res = await erpCall('get_drivers', null, 'GET');
    if (!res.success || !Array.isArray(res.data)) return [];
    return res.data.map(d => ({
      ...d,
      driverName: d.driver_name || d.driverName || '',
      assignedVehicleName: d.assigned_vehicle_name || d.assignedVehicleName || '',
    }));
  }),

  // ── Requester ─────────────────────────────────────────────────────────────

  /** Trả về thông tin requester đã lưu (lần trước đã nhập) */
  getSavedRequester: () => {
    const data = localStorage.getItem(REQUESTER_KEY);
    return data ? JSON.parse(data) : null;
  },

  /** Lưu thông tin requester và đăng nhập */
  loginAsRequester: (employeeId, employeeName) => {
    const info = { employeeId: employeeId.trim(), name: employeeName.trim() };
    localStorage.setItem(REQUESTER_KEY, JSON.stringify(info));

    const user = {
      role: 'requester',
      employeeId: info.employeeId,
      name: info.name,
      loginTime: new Date().toISOString(),
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    return { success: true, user };
  },

  // ── Manager ───────────────────────────────────────────────────────────────

  /**
   * Đăng nhập bằng tài khoản ERPNext.
   * Gọi Frappe /api/method/login để xác thực.
   * Sau khi xác thực vẫn dùng shared API key cho các call tiếp theo.
   */
  loginAsManager: async (username, password) => {
    try {
      const res = await fetch(`${ERP_URL}/api/method/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ usr: username, pwd: password }),
        credentials: 'include',
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, error: 'Sai tài khoản hoặc mật khẩu ERPNext' };
      }

      const user = {
        role: 'dispatcher',
        name: json.full_name || username,
        erpUsername: username,
        loginTime: new Date().toISOString(),
      };
      localStorage.setItem(AUTH_KEY, JSON.stringify(user));
      localStorage.setItem(MANAGER_KEY, username); // lưu email để pre-fill lần sau
      return { success: true, user };
    } catch (err) {
      return { success: false, error: 'Không kết nối được ERPNext' };
    }
  },

  getSavedManagerEmail: () => localStorage.getItem(MANAGER_KEY) || '',

  // ── Common ────────────────────────────────────────────────────────────────

  getCurrentUser: () => {
    const data = localStorage.getItem(AUTH_KEY);
    return data ? JSON.parse(data) : null;
  },

  /** Auto-login: dùng data từ TIQN Zalo Role Map để tạo session.
   *  Sau khi server bỏ TIQN Driver, tài xế = Zalo user có role=driver.
   *  driverId chính là Zalo user ID (docname của Role Map). */
  loginFromZaloRoleMap: (roleMapData, zaloId) => {
    const role = roleMapData.role;
    const displayName = roleMapData.display_name || roleMapData.displayName || roleMapData.full_name || '';
    const phone = roleMapData.phone || '';
    // Ảnh đại diện: avatar_url (ảnh NV từ ERP) → zalo_avatar → trống
    const avatarUrl = roleMapData.avatar_url || roleMapData.avatarUrl || null;
    const zaloAvatar = roleMapData.zalo_avatar || roleMapData.zaloAvatar || roleMapData.avatar || null;
    const avatar = avatarUrl || zaloAvatar || '';
    const initials = roleMapData.initials || null;
    const idByOa = roleMapData.id_by_oa || roleMapData.idByOa || '';
    const dispatcherZaloId = roleMapData.dispatcher_zalo_id || roleMapData.dispatcherZaloId || null;
    const dispatcherName = roleMapData.dispatcher_name || roleMapData.dispatcherName || null;
    const allowUnmatchedRequests = roleMapData.allow_unmatched_requests ?? roleMapData.allowUnmatchedRequests ?? true;
    const base = { zaloUserId: zaloId, phone, avatar, avatarUrl, zaloAvatar, initials, idByOa, dispatcherZaloId, dispatcherName, allowUnmatchedRequests, loginTime: new Date().toISOString() };
    let user;
    if (role === 'driver') {
      // driverId = zaloId (tài xế IS tài khoản Zalo, docname = Zalo user ID)
      const driverEmpName = roleMapData.employee_name || roleMapData.employeeName || '';
      user = {
        ...base, role: 'driver',
        name: driverEmpName || displayName || roleMapData.driver_name || roleMapData.driverName || '',
        driverId: zaloId,
        vehicleId: roleMapData.vehicleId || roleMapData.vehicle || roleMapData.assigned_vehicle || '',
        vehicleName: roleMapData.vehicleName || roleMapData.vehicle_name || '',
        licensePlate: roleMapData.licensePlate || roleMapData.license_plate || '',
        isLeader: !!(roleMapData.is_leader || roleMapData.isLeader),
      };
    } else if (role === 'dispatcher') {
      user = { ...base, role: 'dispatcher', name: displayName || 'Điều hành' };
    } else {
      // employee = mã NV mới (TIQN-1405), employee_name = tên NV theo HR
      // employee_id = field cũ, giữ tương thích
      const empCode = roleMapData.employee || null;
      const empName = roleMapData.employee_name || roleMapData.employeeName || '';
      // Ưu tiên tên NV từ HR khi đã khớp, fallback về display_name (Zalo/quản lý đặt)
      user = {
        ...base, role: 'requester',
        name: (empCode ? empName : '') || displayName || empName || '',
        employee: empCode,
        employeeName: empName,
        employeeStatus: roleMapData.employee_status || roleMapData.employeeStatus || null,
        employeeId: empCode || roleMapData.employee_id || roleMapData.employeeId || zaloId,
      };
    }
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    return { success: true, user };
  },

  /** Lưu Zalo user ID vào profile hiện tại */
  setZaloUserId: (zaloId) => {
    const data = localStorage.getItem(AUTH_KEY);
    if (!data) return;
    const user = JSON.parse(data);
    user.zaloUserId = zaloId;
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  },

  logout: () => {
    localStorage.removeItem(AUTH_KEY);
    // Không xóa REQUESTER_KEY để requester không phải nhập lại mã NV
  },

  isLoggedIn: () => !!localStorage.getItem(AUTH_KEY),
};
