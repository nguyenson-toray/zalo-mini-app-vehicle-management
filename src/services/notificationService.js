/**
 * Notification Service
 * Phase 1: In-app notification history (localStorage)
 * Phase 2: ZNS via Zalo OA (khi mua gói)
 */

import { api } from './erpnextApi';

const NOTIF_KEY = 'vehicle_mgmt_notifications';
const ZNS_ENABLED = false;
const EMAIL_ENABLED = true; // Enable email notifications via ERPNext

const genId = () => `notif_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

// ─── In-app storage ───────────────────────────────────────────────────────────

const storage = {
  getAll: () => {
    try { return JSON.parse(localStorage.getItem(NOTIF_KEY) || '[]'); } catch { return []; }
  },
  save: (list) => {
    // Keep max 100 notifications
    localStorage.setItem(NOTIF_KEY, JSON.stringify(list.slice(0, 100)));
  },
  add: (notif) => {
    const list = storage.getAll();
    list.unshift({ ...notif, id: genId(), createdAt: new Date().toISOString(), read: false });
    storage.save(list);
  },
  markRead: (id) => {
    const list = storage.getAll().map(n => n.id === id ? { ...n, read: true } : n);
    storage.save(list);
  },
  markAllRead: () => {
    const list = storage.getAll().map(n => ({ ...n, read: true }));
    storage.save(list);
  },
  getUnreadCount: () => storage.getAll().filter(n => !n.read).length,
};

// ─── Email helper ─────────────────────────────────────────────────────────

const sendEmailNotification = async ({ recipients, subject, message }) => {
  if (!EMAIL_ENABLED || !recipients || recipients.length === 0) return;
  try {
    await api.sendEmail({ recipients, subject, message });
  } catch (e) {
    console.warn('Email notification failed:', e);
  }
};

// ─── Public API ───────────────────────────────────────────────────────────────

export const notificationService = {
  // Notify dispatcher: new request submitted
  notifyNewRequest: async (request) => {
    storage.add({
      type: 'new_request',
      title: '📋 Yêu cầu xe mới',
      body: `${request.employeeName} cần xe: ${request.fromLocation} → ${request.toLocation}`,
      targetRole: 'dispatcher',
      refId: request.id,
      refType: 'request',
    });
    if (ZNS_ENABLED) {
      // TODO: ZNS API call to dispatcher's Zalo
    }
    // Email notification to dispatchers
    sendEmailNotification({
      recipients: ['fleet@tiqn.com.vn'],
      subject: `[Yêu cầu xe mới] ${request.employeeName}`,
      message: `Yêu cầu xe mới từ ${request.employeeName}:\n${request.fromLocation} → ${request.toLocation}\nNgày: ${request.date || ''}\nGhi chú: ${request.notes || 'Không'}`,
    });
  },

  // Notify requester + driver: trip assigned
  notifyTripAssigned: async (request, trip, driver) => {
    storage.add({
      type: 'trip_assigned',
      title: '✅ Yêu cầu đã được xếp xe',
      body: `Xe ${trip.vehicleId} • Tài xế: ${driver.name} • Giờ: ${trip.departTime}`,
      targetRole: 'requester',
      targetId: request.employeeId,
      refId: request.id,
      refType: 'request',
    });
    storage.add({
      type: 'trip_assigned',
      title: '🚗 Bạn có chuyến mới',
      body: `${trip.departTime} • ${trip.fromLocation} → ${trip.toLocation}`,
      targetRole: 'driver',
      targetId: driver.id,
      refId: trip.id,
      refType: 'trip',
    });
    if (ZNS_ENABLED) {
      // TODO: ZNS calls
    }
  },

  // Notify requester: request rejected
  notifyRequestRejected: async (request) => {
    storage.add({
      type: 'request_rejected',
      title: '❌ Yêu cầu xe bị từ chối',
      body: `Lý do: ${request.rejectionReason || 'Không phù hợp'}`,
      targetRole: 'requester',
      targetId: request.employeeId,
      refId: request.id,
      refType: 'request',
    });
    if (ZNS_ENABLED) {
      // TODO: ZNS call
    }
  },

  // Notify driver: dispatcher changed route while trip is in progress
  notifyRouteChanged: (trip, driver) => {
    storage.add({
      type: 'route_changed',
      title: '⚠️ Lộ trình chuyến đã thay đổi',
      body: `${trip.fromLocation} → ${trip.toLocation}${trip.dispatcherNote ? ' • ' + trip.dispatcherNote : ''}`,
      targetRole: 'driver',
      targetId: driver.id,
      refId: trip.id,
      refType: 'trip',
    });
  },

  // Notify driver: upcoming fixed trip (called by scheduler)
  notifyUpcomingTrip: async (trip, driver) => {
    storage.add({
      type: 'upcoming_trip',
      title: '⏰ Chuyến xe sắp khởi hành',
      body: `${trip.tripName} lúc ${trip.departTime} — còn 30 phút`,
      targetRole: 'driver',
      targetId: driver.id,
      refId: trip.id,
      refType: 'trip',
    });
  },

  // ─── Read API ─────────────────────────────────────────────────────────────
  getNotifications: (role, userId) => {
    const all = storage.getAll();
    return all.filter(n => n.targetRole === role || !n.targetRole);
  },

  getUnreadCount: (role) => {
    if (!role) return storage.getUnreadCount();
    return storage.getAll().filter(n => !n.read && (n.targetRole === role || !n.targetRole)).length;
  },
  markRead: (id) => storage.markRead(id),
  markAllRead: () => storage.markAllRead(),

  // ─── Email API ──────────────────────────────────────────────────────────
  sendEmail: sendEmailNotification,
};
