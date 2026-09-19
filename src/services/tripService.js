
// Trip & Request Service - Business Logic Layer
// Phase 1: dùng localStorage mock (./api)
// Phase 2: đổi import sang ./erpnextApi để kết nối ERPNext
import { api, localNow } from './erpnextApi';

const getTodayStr = () => new Date().toISOString().split('T')[0];

// ==================== TRIP METHODS ====================

export const tripService = {
  getTodayTrips: async () => {
    const res = await api.get('/trips');
    if (!res.success) return [];
    const today = getTodayStr();
    return res.data.filter(t => (t.date || t.tripDate) === today);
  },

  getTripById: async (id) => {
    const res = await api.get(`/trips/${id}`);
    return res.success ? res.data : null;
  },

  getTripsByVehicle: async (vehicleId) => {
    const res = await api.get('/trips');
    if (!res.success) return [];
    return res.data.filter(t => t.vehicleId === vehicleId);
  },

  getTripsByDriver: async (driverId) => {
    const res = await api.get('/trips');
    if (!res.success) return [];
    return res.data.filter(t => t.driverId === driverId);
  },

  getTodayTripsByDriver: async (driverId) => {
    const res = await api.getTodayTripsByDriver(driverId);
    if (!res.success) return [];
    // Fallback: if server returns all trips, filter locally
    const today = getTodayStr();
    const data = Array.isArray(res.data) ? res.data : [];
    return data.filter(t => !t.date || (t.date || t.tripDate) === today);
  },

  createTrip: async (tripData) => {
    const payload = {
      tripType: 'on_demand',
      status: 'scheduled',
      passengers: [],
      kmStart: null,
      kmEnd: null,
      kmStartPhoto: null,
      kmEndPhoto: null,
      additionalCost: null,
      notes: '',
      checkoutNotes: '',
      checkinTime: null,
      checkoutTime: null,
      ...tripData
    };
    const res = await api.post('/trips', payload);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  updateTripStatus: async (id, status) => {
    const res = await api.put(`/trips/${id}`, { status });
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  confirmTrip: async (id) => {
    const res = await api.put(`/trips/${id}`, {
      status: 'confirmed',
    });
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  cancelTrip: async (id, reason = '') => {
    const res = await api.cancelTrip(id, reason);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  // Get fixed templates for driver that haven't been started today
  // driverId: ERPNext docname hoặc integer; localDriverId: integer từ DRIVERS constant
  getAvailableFixedTemplatesForDriver: async (driverId, localDriverId) => {
    const { FIXED_TRIP_TEMPLATES } = await import('../constants/fixedTrips');
    // Ưu tiên localDriverId (integer) để match với template, fallback về driverId
    const matchId = localDriverId != null ? localDriverId : driverId;
    const driverTemplates = FIXED_TRIP_TEMPLATES.filter(t =>
      String(t.driverId) === String(matchId)
    );

    const res = await api.get('/trips');
    const today = getTodayStr();
    const todayFixed = res.success
      ? res.data.filter(t =>
        t.date === today && t.tripType === 'fixed' &&
        (String(t.driverId) === String(driverId) || String(t.driverId) === String(matchId))
      )
      : [];

    // Return templates that don't have a trip record yet today
    return driverTemplates.filter(tmpl =>
      !todayFixed.some(t => t.templateId === tmpl.id)
    );
  },

  // Driver initiates a fixed trip from a template
  // overrideDriverId: ERPNext docname của tài xế (nếu dùng ERPNext auth)
  createTripFromTemplate: async (templateId, overrideDriverId) => {
    const { FIXED_TRIP_TEMPLATES } = await import('../constants/fixedTrips');
    const tmpl = FIXED_TRIP_TEMPLATES.find(t => t.id === templateId);
    if (!tmpl) return { success: false, error: 'Không tìm thấy mẫu chuyến' };

    const today = getTodayStr();

    // Idempotent: return existing trip if already created today
    const res = await api.get('/trips');
    if (res.success) {
      const existing = res.data.find(
        t => t.templateId === templateId && t.date === today
      );
      if (existing) return { success: true, data: existing };
    }

    const payload = {
      templateId: tmpl.id,
      tripType: 'fixed',
      status: 'confirmed',
      vehicleId: tmpl.vehicleId,
      driverId: overrideDriverId || tmpl.driverId,
      date: today,
      departTime: tmpl.departTime,
      tripName: tmpl.tripName,
      fromLocation: tmpl.fromLocation,
      toLocation: tmpl.toLocation,
      stops: tmpl.stops,
      passengers: [],
      kmStart: null, kmEnd: null,
      kmStartPhoto: null, kmEndPhoto: null,
      additionalCost: null,
      checkinNotes: '', checkoutNotes: '',
      checkinTime: null, checkoutTime: null,
      routeChanged: false,
    };

    const createRes = await api.post('/trips', payload);
    return createRes.success
      ? { success: true, data: createRes.data }
      : { success: false, error: createRes.error };
  },

  // Get the last completed trip for a vehicle today (for KM auto-fill)
  getLastCompletedTripByVehicle: async (vehicleId) => {
    const res = await api.getLastCompletedTripByVehicle(vehicleId);
    if (res.success && res.data) return res.data;
    // Client-side fallback if endpoint not available
    const allRes = await api.get('/trips');
    if (!allRes.success) return null;
    const today = getTodayStr();
    const completed = allRes.data
      .filter(t => (String(t.vehicleId) === String(vehicleId) || t.vehicle === vehicleId)
        && (t.date || t.tripDate) === today && t.status === 'completed' && t.kmEnd)
      .sort((a, b) => new Date(b.checkoutTime) - new Date(a.checkoutTime));
    return completed[0] || null;
  },

  checkinTrip: async (id, { kmStart, kmStartPhoto, checkinNotes }) => {
    if (!kmStart) return { success: false, error: 'KM đầu là bắt buộc' };

    // Update vehicle status to in_trip
    const tripRes = await api.get(`/trips/${id}`);
    if (tripRes.success) {
      await api.put(`/vehicles/${tripRes.data.vehicleId}`, { status: 'in_trip' });
    }

    const res = await api.put(`/trips/${id}`, {
      status: 'in_progress',
      checkinTime: localNow(),
      kmStart: parseFloat(kmStart),
      kmStartPhoto: kmStartPhoto || null,
      checkinNotes: checkinNotes || '',
    });
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  checkoutTrip: async (id, { kmEnd, kmEndPhoto, notes, additionalCost }) => {
    if (!kmEnd) return { success: false, error: 'KM cuối là bắt buộc' };

    // Check kmEnd > kmStart
    const tripRes = await api.get(`/trips/${id}`);
    if (tripRes.success && tripRes.data.kmStart && parseFloat(kmEnd) <= tripRes.data.kmStart) {
      return { success: false, error: 'KM cuối phải lớn hơn KM đầu' };
    }

    // Update vehicle status back to available
    if (tripRes.success) {
      await api.put(`/vehicles/${tripRes.data.vehicleId}`, { status: 'available' });
    }

    const res = await api.put(`/trips/${id}`, {
      status: 'completed',
      checkoutTime: localNow(),
      kmEnd: parseFloat(kmEnd),
      kmEndPhoto: kmEndPhoto || null,
      checkoutNotes: notes || '',
      additionalCost: additionalCost ? parseFloat(additionalCost) : null
    });
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  // Dispatcher updates route (works for any status except completed/cancelled)
  // If trip is in_progress, sets routeChanged=true and notifies driver
  updateTripRoute: async (id, { fromLocation, toLocation, dispatcherNote }) => {
    const res = await api.updateTripRoute(id, fromLocation, toLocation, dispatcherNote);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  // Driver acknowledges the route change
  acknowledgeRouteChange: async (id) => {
    const res = await api.acknowledgeRouteChange(id);
    return res.success ? { success: true } : { success: false };
  },

  getTodayStats: async () => {
    const res = await api.getTodayStats();
    if (res.success && res.data && typeof res.data === 'object') {
      // Server returns: { scheduled, confirmed, in_progress, completed, cancelled, pending }
      const d = res.data;
      return {
        total: (d.scheduled || 0) + (d.confirmed || 0) + (d.inProgress || 0) + (d.completed || 0) + (d.cancelled || 0),
        inProgress: d.inProgress || d.in_progress || 0,
        completed: d.completed || 0,
        pending: (d.scheduled || 0) + (d.confirmed || 0),
        cancelled: d.cancelled || 0,
      };
    }
    // Client-side fallback
    const allRes = await api.get('/trips');
    if (!allRes.success) return { total: 0, inProgress: 0, completed: 0, pending: 0 };
    const today = getTodayStr();
    const trips = allRes.data.filter(t => (t.date || t.tripDate) === today);
    return {
      total: trips.length,
      inProgress: trips.filter(t => t.status === 'in_progress').length,
      completed: trips.filter(t => t.status === 'completed').length,
      pending: trips.filter(t => t.status === 'scheduled' || t.status === 'confirmed').length,
      cancelled: trips.filter(t => t.status === 'cancelled').length,
    };
  },

  getAllTrips: async (filters = {}) => {
    const res = await api.get('/trips');
    if (!res.success) return [];
    let trips = res.data;
    const { startDate, endDate, vehicleId, status } = filters;
    if (startDate) trips = trips.filter(t => (t.date || '') >= startDate);
    if (endDate) trips = trips.filter(t => (t.date || '') <= endDate);
    if (vehicleId) trips = trips.filter(t => String(t.vehicleId || t.vehicle || '') === String(vehicleId));
    if (status) trips = trips.filter(t => t.status === status);
    return trips;
  },

  // Báo cáo từ server: trả { trips, summary } với km_by_vehicle, km_by_driver, totals
  getTripReport: async (startDate, endDate, vehicle, driver) => {
    const res = await api.getTripReport(startDate, endDate, vehicle || null, driver || null);
    if (!res.success) return { trips: [], summary: null };
    const raw = res.data;
    // Server trả { trips: [...], summary: {...} }
    const trips = Array.isArray(raw?.trips) ? raw.trips : (Array.isArray(raw) ? raw : []);
    const summary = raw?.summary || null;
    return { trips, summary };
  },

  updateTrip: async (id, updateData) => {
    const res = await api.put(`/trips/${id}`, updateData);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  }
};

// ==================== REQUEST METHODS ====================

export const requestService = {
  getRequests: async (status) => {
    const res = await api.getRequests(status);
    if (!res.success) return [];
    return Array.isArray(res.data) ? res.data : [];
  },

  getMyRequests: async (employeeId) => {
    if (!employeeId) return [];

    // Sau fromErpNext(): employee_id_display → employeeId
    const isOwn = (r) => r.employeeId === employeeId;

    const res = await api.getMyRequests(employeeId);
    if (res.success && Array.isArray(res.data)) {
      // Luôn filter client-side, kể cả khi server đã filter,
      // để đảm bảo requester không thấy request của người khác
      // dù server có bug hoặc không hỗ trợ param employee_id.
      return res.data.filter(isOwn);
    }

    // Network fallback
    const allRes = await api.get('/requests');
    if (!allRes.success) return [];
    return (Array.isArray(allRes.data) ? allRes.data : []).filter(isOwn);
  },

  getRequestById: async (id) => {
    const res = await api.get(`/requests/${id}`);
    return res.success ? res.data : null;
  },

  submitRequest: async (data) => {
    const payload = {
      status: 'pending',
      rejectionReason: null,
      assignedTripId: null,
      submitTime: localNow(),
      passengerCount: data.passengerCount || 1,
      ...data
    };
    const res = await api.post('/requests', payload);
    if (res.success) {
      // Notify dispatcher (stub)
      try {
        const { notificationService } = await import('./notificationService');
        notificationService.notifyNewRequest(res.data);
      } catch (e) { /* silent */ }
    }
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  cancelRequest: async (id) => {
    const res = await api.put(`/requests/${id}`, { status: 'cancelled' });
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  // Cập nhật nội dung yêu cầu (chỉ khi status = pending)
  // ERPNext cần thêm các field này vào REQUEST_EDITABLE_FIELDS
  updateRequest: async (id, data) => {
    // Chỉ gửi các field nội dung (không gửi employeeId, employeeName, zaloUserId — readonly)
    const { employeeId, employeeName, zaloUserId, ...editableData } = data;
    const res = await api.put(`/requests/${id}`, editableData);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  approveRequest: async (_id) => {
    // Deprecated: tạo chuyến = duyệt tự động, không cần approve riêng
    console.warn('[requestService.approveRequest] Deprecated — use combineRequestsToTrip instead');
    return { success: true };
  },

  rejectRequest: async (id, reason) => {
    const res = await api.put(`/requests/${id}`, {
      status: 'rejected',
      rejectionReason: reason || 'Không phù hợp'
    });
    if (res.success) {
      try {
        const { notificationService } = await import('./notificationService');
        notificationService.notifyRequestRejected(res.data);
      } catch (e) { /* silent */ }
    }
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  assignRequestToTrip: async (requestId, tripId) => {
    // Get request info
    const reqRes = await api.get(`/requests/${requestId}`);
    if (!reqRes.success) return { success: false, error: 'Không tìm thấy yêu cầu' };

    const request = reqRes.data;

    // Get trip info
    const tripRes = await api.get(`/trips/${tripId}`);
    if (!tripRes.success) return { success: false, error: 'Không tìm thấy chuyến' };

    const trip = tripRes.data;

    // Add passenger to trip
    const newPassenger = {
      requestId,
      passengerName: request.employeeName,
      fromLocation: request.fromLocation,
      order: (trip.passengers || []).length + 1
    };
    const updatedPassengers = [...(trip.passengers || []), newPassenger];
    await api.put(`/trips/${tripId}`, { passengers: updatedPassengers });

    // Update request status
    const res = await api.put(`/requests/${requestId}`, {
      status: 'assigned',
      assignedTripId: tripId
    });
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  combineRequestsToTrip: async (requestIds, tripData) => {
    const normalizeRequestNames = (ids) => {
      const list = Array.isArray(ids) ? ids : [ids];
      return [...new Set(
        list.flatMap(item => {
          if (Array.isArray(item)) return normalizeRequestNames(item);
          if (item && typeof item === 'object') {
            return normalizeRequestNames([item.name || item.id || item.requestName || item.request_id || item.requestId]);
          }
          const value = String(item ?? '').trim();
          return value ? [value] : [];
        })
      )];
    };

    const requestNames = normalizeRequestNames(requestIds);
    if (!requestNames.length) {
      return { success: false, error: 'Chưa chọn yêu cầu nào để xếp xe' };
    }

    // ERPNext contract: request_names must be a list of document names, not local row IDs.
    const payload = {
      request_names: requestNames,
      ...tripData,
      tripType: 'on_demand',
      status: 'scheduled',
    };
    const res = await api.combineRequestsToTrip(payload);
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error || 'Không tạo được chuyến' };
  }
};

// ==================== VEHICLE METHODS ====================

export const vehicleService = {
  getVehicles: async () => {
    const res = await api.get('/vehicles');
    return res.success ? res.data : [];
  },

  updateVehicleStatus: async (id, status) => {
    const res = await api.put(`/vehicles/${id}`, { status });
    return res.success ? { success: true, data: res.data } : { success: false, error: res.error };
  },

  getVehicleStatus: async () => {
    const [vehiclesRes, tripsRes] = await Promise.all([
      api.get('/vehicles'),
      api.get('/trips')
    ]);
    if (!vehiclesRes.success) return [];

    const today = getTodayStr();
    const todayTrips = tripsRes.success
      ? tripsRes.data.filter(t => t.date === today && t.status === 'in_progress')
      : [];

    return vehiclesRes.data.map(v => ({
      ...v,
      currentTrip: todayTrips.find(t => t.vehicleId === v.id) || null
    }));
  }
};
