import { useState, useEffect } from 'react';
import { Box, Button, Input, Page, Select, Spinner, Text, useLocation, useNavigate, useParams, useSnackbar } from 'zmp-ui';

const { Option } = Select;
import AppHeader from '../../components/AppHeader';
import { tripService, requestService, vehicleService } from '../../services/tripService';
import { authService } from '../../services/authService';
import { VEHICLES, DRIVERS, VEHICLE_STATUS_CONFIG } from '../../constants/vehicles';
import { COLORS } from '../../constants/color';

const timeNowPlus = (mins) => {
  const d = new Date();
  d.setMinutes(d.getMinutes() + mins);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const fmtTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function TripForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const { openSnackbar } = useSnackbar();
  const isEdit = !!id;
  const today = new Date().toISOString().split('T')[0];

  // Pre-selected request IDs & data: prefer state (reliable), fallback to URL query
  const stateIds = location.state?.requestIds || [];
  const stateRequests = location.state?.requests || [];
  const urlParams = new URLSearchParams(window.location.hash.split('?')[1] || '');
  const urlIds = (urlParams.get('requestIds') || '').split(',').filter(Boolean).map(String);
  const preloadedIds = stateIds.length > 0 ? stateIds : urlIds;

  const hasRequests = preloadedIds.length > 0;

  const [form, setForm] = useState({
    tripType: hasRequests ? 'on_demand' : 'fixed',
    vehicleId: '',
    driverId: '',
    date: today,
    departTime: timeNowPlus(20),
    fromLocation: '',
    toLocation: '',
    notes: '',
  });
  const [passengers, setPassengers] = useState([]);

  // Data lists
  const [vehicleList, setVehicleList] = useState([]); // includes status
  const [driverList, setDriverList] = useState([]);
  const [pendingRequests, setPendingRequests] = useState(stateRequests);

  // Selection
  const [selectedReqIds, setSelectedReqIds] = useState(preloadedIds);
  const [autoDriver, setAutoDriver] = useState(null);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadMeta();
    if (isEdit) loadTrip();
    console.log('[TripForm] preloadedIds:', preloadedIds, 'from state:', stateIds, 'from URL:', urlIds);
  }, [id]);

  // Khi danh sách requests + selectedReqIds thay đổi → auto-fill form
  useEffect(() => {
    console.log('[TripForm] auto-fill check:', { pendingCount: pendingRequests.length, selectedCount: selectedReqIds.length, selectedReqIds });
    if (pendingRequests.length === 0 || selectedReqIds.length === 0) return;
    const selectedSet = new Set(selectedReqIds.map(String));
    const selected = pendingRequests.filter(r => selectedSet.has(String(r.id)) || selectedSet.has(String(r.name)));
    console.log('[TripForm] matched requests:', selected.length, 'of', pendingRequests.length);
    if (selected.length === 0) return;
    const first = selected[0];

    // Lấy ngày & giờ từ requestTime của yêu cầu đầu tiên
    let reqDate = today;
    let reqTime = timeNowPlus(20);
    if (first.requestTime) {
      const dt = new Date(first.requestTime);
      if (!isNaN(dt.getTime())) {
        reqDate = dt.toISOString().split('T')[0];
        reqTime = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
      }
    }

    // Gom mục đích từ tất cả requests (bỏ trùng, bỏ trống)
    const purposes = [...new Set(selected.map(r => r.purpose?.trim()).filter(Boolean))];
    const combinedPurpose = purposes.join(' | ');

    // Gom ghi chú
    const notes = [...new Set(selected.map(r => r.notes?.trim()).filter(Boolean))];
    const combinedNotes = notes.join(' | ');

    setForm(f => ({
      ...f,
      date: reqDate,
      departTime: reqTime,
      fromLocation: first.fromLocation || f.fromLocation,
      toLocation: first.toLocation || f.toLocation,
      notes: combinedPurpose ? `${combinedPurpose}${combinedNotes ? ` | ${combinedNotes}` : ''}` : (combinedNotes || f.notes),
    }));
    setPassengers(selected.map((r, i) => ({
      requestId: r.id || r.name,
      passengerName: r.employeeName,
      fromLocation: r.fromLocation,
      order: i + 1,
    })));
  }, [selectedReqIds, pendingRequests]);

  const loadMeta = async () => {
    try {
      const [vList, dList, reqs] = await Promise.all([
        vehicleService.getVehicleStatus(),
        authService.getDriverList(),
        requestService.getRequests('pending'),
      ]);
      setVehicleList(Array.isArray(vList) && vList.length > 0 ? vList : VEHICLES);
      setDriverList(Array.isArray(dList) && dList.length > 0 ? dList : DRIVERS);
      // Merge: keep stateRequests that aren't in API results (in case status changed)
      const apiReqs = Array.isArray(reqs) ? reqs : [];
      if (stateRequests.length > 0) {
        const apiKeys = new Set(apiReqs.map(r => String(r.name || r.id)));
        const extra = stateRequests.filter(r => !apiKeys.has(String(r.name || r.id)));
        setPendingRequests([...apiReqs, ...extra]);
      } else {
        setPendingRequests(apiReqs);
      }
    } catch (e) {
      console.error('loadMeta error:', e);
      setVehicleList(VEHICLES);
      setDriverList(DRIVERS);
      if (stateRequests.length === 0) setPendingRequests([]);
    }
  };

  const loadTrip = async () => {
    setLoading(true);
    const trip = await tripService.getTripById(id);
    if (trip) {
      setForm({
        tripType: trip.tripType || 'fixed',
        vehicleId: trip.vehicleId || '',
        driverId: trip.driverId || '',
        date: trip.date || today,
        departTime: trip.departTime || timeNowPlus(20),
        fromLocation: trip.fromLocation || '',
        toLocation: trip.toLocation || '',
        notes: trip.notes || '',
      });
      setPassengers(trip.passengers || []);
    }
    setLoading(false);
  };

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  const getDriverDisplayName = (d) => d.driver_name || d.name || '';
  const getDriverId = (d) => String(d.name || d.id || '');

  const findDefaultDriver = (vehicleId, drivers) => {
    if (!vehicleId) return null;
    return drivers.find(d =>
      d.assigned_vehicle === vehicleId ||
      String(d.vehicleId) === String(vehicleId)
    ) || null;
  };

  const getVehicleStatusInfo = (v) => {
    const status = v.status || (v.currentTrip ? 'in_trip' : 'available');
    return VEHICLE_STATUS_CONFIG[status] || VEHICLE_STATUS_CONFIG.available;
  };

  // ─── Handlers ────────────────────────────────────────────────────────────────

  const handleVehicleChange = (vehicleId) => {
    const drivers = driverList.length > 0 ? driverList : DRIVERS;
    const defDriver = findDefaultDriver(vehicleId, drivers);
    setForm(f => ({ ...f, vehicleId, driverId: defDriver ? getDriverId(defDriver) : '' }));
    setAutoDriver(defDriver ? { displayName: getDriverDisplayName(defDriver), phone: defDriver.phone || '' } : null);
    setErrors(e => ({ ...e, vehicleId: '', driverId: '' }));
  };

  const handleDriverChange = (driverId) => {
    setForm(f => ({ ...f, driverId }));
    const drivers = driverList.length > 0 ? driverList : DRIVERS;
    const defDriver = findDefaultDriver(form.vehicleId, drivers);
    if (defDriver && getDriverId(defDriver) !== driverId) setAutoDriver(null);
    setErrors(e => ({ ...e, driverId: '' }));
  };

  const movePassenger = (index, dir) => {
    const newList = [...passengers];
    const swap = index + dir;
    if (swap < 0 || swap >= newList.length) return;
    [newList[index], newList[swap]] = [newList[swap], newList[index]];
    newList.forEach((p, i) => p.order = i + 1);
    setPassengers(newList);
  };

  const removePassenger = (index) => {
    const p = passengers[index];
    setPassengers(passengers.filter((_, i) => i !== index).map((x, i) => ({ ...x, order: i + 1 })));
    if (p.requestId) setSelectedReqIds(prev => prev.filter(id => String(id) !== String(p.requestId)));
  };

  // ─── Submit ───────────────────────────────────────────────────────────────────

  const validate = () => {
    const e = {};
    if (!form.vehicleId) e.vehicleId = 'Vui lòng chọn xe';
    if (!form.date) e.date = 'Vui lòng chọn ngày';
    if (!form.departTime) e.departTime = 'Vui lòng nhập giờ khởi hành';
    if (!form.fromLocation.trim()) e.fromLocation = 'Vui lòng nhập điểm xuất phát';
    if (!form.toLocation.trim()) e.toLocation = 'Vui lòng nhập điểm đến';
    return e;
  };

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    setSubmitting(true);

    const payload = {
      ...form,
      passengers,
      tripName: `Chuyến ${form.fromLocation} → ${form.toLocation}`,
    };

    if (!form.driverId) {
      delete payload.driverId;
    }

    const selectedSet = new Set(selectedReqIds.map(String));
    const requestNames = pendingRequests
      .filter(r => selectedSet.has(String(r.id)) || selectedSet.has(String(r.name)))
      .map(r => String(r.name || r.id || '').trim())
      .filter(Boolean);

    let result;
    if (isEdit) {
      result = await tripService.updateTrip(id, payload);
    } else if (requestNames.length > 0) {
      // Tạo chuyến + duyệt tất cả requests đã chọn (xếp xe = duyệt)
      result = await requestService.combineRequestsToTrip(requestNames, payload);
    } else {
      result = await tripService.createTrFip(payload);
    }
    console.log('handleSubmit result:', result);
    setSubmitting(false);
    if (result.success) {
      openSnackbar({ text: isEdit ? 'Đã cập nhật chuyến' : 'Đã tạo chuyến & duyệt yêu cầu', type: 'success', duration: 2000 });
      navigate('/dispatcher');
    } else {
      openSnackbar({ text: result.error || 'Có lỗi xảy ra', type: 'error', duration: 3000 });
    }
  };

  if (loading) return (
    <Page><Box style={{ textAlign: 'center', padding: '60px 0' }}><Spinner /></Box></Page>
  );

  const vehicles = vehicleList.length > 0 ? vehicleList : VEHICLES;
  const drivers = driverList.length > 0 ? driverList : DRIVERS;

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        title={isEdit ? 'Sửa chuyến xe' : hasRequests ? `Tạo chuyến (${preloadedIds.length} yêu cầu)` : 'Tạo chuyến xe'}
        onBack={() => navigate(-1)}

      />

      <Box style={{ padding: '16px', paddingBottom: '100px' }}>

        {/* ── Selected requests (chỉ hiện khi tạo từ yêu cầu) ── */}
        {!isEdit && hasRequests && (
          <Box style={{ marginBottom: '16px' }}>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '8px' }}>
              📋 Yêu cầu đã chọn ({selectedReqIds.length})
            </Text>
            {pendingRequests
              .filter(req => {
                const reqKey = String(req.name || req.id);
                return selectedReqIds.some(sid => String(sid) === reqKey || String(sid) === String(req.id));
              })
              .map(req => (
                <Box
                  key={req.name || req.id}
                  style={{
                    background: COLORS.BG_PRIMARY, borderRadius: '12px', padding: '10px 14px', marginBottom: '8px',
                    border: `1.5px solid ${COLORS.PRIMARY}30`,
                  }}
                >
                  <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                    <Text bold style={{ fontSize: '13px', color: COLORS.TEXT }}>👤 {req.employeeName}</Text>
                    <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>
                      {req.requestTime ? new Date(req.requestTime).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) : ''} {fmtTime(req.requestTime)}
                    </Text>
                  </Box>
                  <Text style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY }}>
                    📍 {req.fromLocation} → {req.toLocation}
                  </Text>
                  {req.purpose && (
                    <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED, marginTop: 2 }}>📝 {req.purpose}</Text>
                  )}
                  {req.passengerCount > 1 && (
                    <Text style={{ fontSize: '11px', color: COLORS.PRIMARY, marginTop: 2 }}>👥 {req.passengerCount} người</Text>
                  )}
                </Box>
              ))
            }
            {pendingRequests.filter(req => {
              const reqKey = String(req.name || req.id);
              return selectedReqIds.some(sid => String(sid) === reqKey || String(sid) === String(req.id));
            }).length === 0 && selectedReqIds.length > 0 && (
                <Box style={{ background: COLORS.BG_WARNING, borderRadius: 10, padding: '10px 14px' }}>
                  <Text style={{ fontSize: 12, color: COLORS.WARNING }}>
                    ⏳ Đang tải thông tin yêu cầu...
                  </Text>
                </Box>
              )}
          </Box>
        )}

        {/* Vehicle */}
        <Box style={{ marginBottom: autoDriver ? '8px' : '16px' }}>
          <Text style={{ fontSize: '13px', fontWeight: 600, color: COLORS.TEXT_SECONDARY, marginBottom: '6px' }}>Xe *</Text>
          <Select
            placeholder="-- Chọn xe --"
            value={form.vehicleId}
            onChange={(val) => handleVehicleChange(val)}
            closeOnSelect
            style={{ width: '100%' }}
          >
            {vehicles.map(v => {
              const cfg = getVehicleStatusInfo(v);
              const name = v.vehicleName || v.name;
              const plate = v.licensePlate || v.plate;
              const statusLabel = (v.status || 'available') === 'available' ? '' : ` — ${cfg.label}`;
              return (
                <Option key={v.id} value={v.id} title={`${name} • ${plate}${statusLabel}`}>
                  {cfg.icon} {name} • {plate}{statusLabel}
                </Option>
              );
            })}
          </Select>
          {errors.vehicleId && <Text style={{ fontSize: '11px', color: COLORS.ERROR, marginTop: '4px' }}>{errors.vehicleId}</Text>}
        </Box>

        {/* Driver badge */}
        {autoDriver && (
          <Box style={{
            background: COLORS.BG_SUCCESS, borderRadius: '10px', padding: '10px 14px',
            marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px',
            border: `1px solid ${COLORS.BG_SUCCESS}`,
          }}>
            <Text style={{ fontSize: '20px' }}>🧑‍✈️</Text>
            <Box style={{ flex: 1 }}>
              <Text style={{ fontSize: '11px', color: COLORS.SUCCESS, fontWeight: 600 }}>Tài xế mặc định</Text>
              <Text bold style={{ fontSize: '14px', color: COLORS.SUCCESS }}>
                {autoDriver.displayName}{autoDriver.phone ? ` • ${autoDriver.phone}` : ''}
              </Text>
            </Box>
            <Text style={{ fontSize: '11px', color: COLORS.SUCCESS }}>✓ Tự động</Text>
          </Box>
        )}

        {/* Driver */}
        <Box style={{ marginBottom: '16px' }}>
          <Text style={{ fontSize: '13px', fontWeight: 600, color: COLORS.TEXT_SECONDARY, marginBottom: '6px' }}>Tài xế *</Text>
          <Select
            placeholder="-- Chọn tài xế --"
            value={form.driverId}
            onChange={(val) => handleDriverChange(val)}
            style={{ width: '100%' }}
          >
            {drivers.map(d => (
              <Option key={getDriverId(d)} value={getDriverId(d)} title={getDriverDisplayName(d)}>
                {getDriverDisplayName(d)}{d.phone ? ` • ${d.phone}` : ''}
              </Option>
            ))}
          </Select>
          {errors.driverId && <Text style={{ fontSize: '11px', color: COLORS.ERROR, marginTop: '4px' }}>{errors.driverId}</Text>}
        </Box>

        {/* Date + Time */}
        <Box style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
          <Box style={{ flex: 1 }}>
            <Input
              label="Ngày *"
              type="date"
              value={form.date}
              onChange={(e) => setForm(f => ({ ...f, date: e.target.value }))}
              status={errors.date ? 'error' : ''}
              errorText={errors.date}
            />
          </Box>
          <Box style={{ flex: 1 }}>
            <Input
              label="Giờ khởi hành *"
              type="time"
              value={form.departTime}
              onChange={(e) => setForm(f => ({ ...f, departTime: e.target.value }))}
              status={errors.departTime ? 'error' : ''}
              errorText={errors.departTime}
            />
          </Box>
        </Box>

        {/* From / To */}
        {['fromLocation', 'toLocation'].map((key) => (
          <Box key={key} style={{ marginBottom: '16px' }}>
            <Input
              label={key === 'fromLocation' ? 'Điểm xuất phát *' : 'Điểm đến *'}
              placeholder={key === 'fromLocation' ? 'VD: Công ty' : 'VD: UBND Tỉnh'}
              value={form[key]}
              onChange={(e) => { setForm(f => ({ ...f, [key]: e.target.value })); setErrors(er => ({ ...er, [key]: '' })); }}
              status={errors[key] ? 'error' : ''}
              errorText={errors[key]}
              clearable
            />
          </Box>
        ))}

        {/* Notes */}
        <Box style={{ marginBottom: '16px' }}>
          <Text style={{ fontSize: '13px', fontWeight: 600, color: COLORS.TEXT_SECONDARY, marginBottom: '6px' }}>Ghi chú</Text>
          <textarea
            value={form.notes}
            onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))}
            placeholder="Ghi chú thêm (không bắt buộc)..."
            rows={2}
            style={{
              width: '100%', padding: '10px 12px', borderRadius: '10px',
              border: `1.5px solid ${COLORS.BORDER}`, fontSize: '14px', fontFamily: 'inherit',
              resize: 'none', boxSizing: 'border-box', outline: 'none',
            }}
          />
        </Box>

        {/* Passengers */}
        {passengers.length > 0 && (
          <Box style={{ marginBottom: '16px' }}>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '10px' }}>
              👥 Hành khách ({passengers.length})
            </Text>
            {passengers.map((p, i) => (
              <Box key={i} style={{
                background: 'white', borderRadius: '10px', padding: '10px 12px',
                marginBottom: '8px', border: `1px solid ${COLORS.BORDER}`,
                display: 'flex', alignItems: 'center', gap: '10px',
              }}>
                <Text bold style={{ fontSize: '13px', color: COLORS.TEXT_MUTED, minWidth: '20px' }}>#{p.order}</Text>
                <Box style={{ flex: 1 }}>
                  <Text style={{ fontSize: '13px', color: COLORS.TEXT, fontWeight: 600 }}>{p.passengerName || p.name}</Text>
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>{p.fromLocation}</Text>
                </Box>
                <Box style={{ display: 'flex', gap: '4px' }}>
                  <Button onClick={() => movePassenger(i, -1)} style={{ width: '28px', height: '28px', background: COLORS.BG_MUTED, color: COLORS.TEXT_MUTED, border: 'none', borderRadius: '6px', padding: 0 }}>↑</Button>
                  <Button onClick={() => movePassenger(i, 1)} style={{ width: '28px', height: '28px', background: COLORS.BG_MUTED, color: COLORS.TEXT_MUTED, border: 'none', borderRadius: '6px', padding: 0 }}>↓</Button>
                  <Button onClick={() => removePassenger(i)} style={{ width: '28px', height: '28px', background: COLORS.BG_ERROR, color: COLORS.ERROR, border: 'none', borderRadius: '6px', padding: 0 }}>✕</Button>
                </Box>
              </Box>
            ))}
          </Box>
        )}

        {/* Submit */}
        <Box style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '12px 16px', background: 'white', boxShadow: COLORS.SHADOW_BOTTOM }}>
          <Button
            onClick={handleSubmit}
            loading={submitting}
            style={{
              width: '100%', height: '50px', background: COLORS.PRIMARY, color: 'white',
              border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: 600,
            }}
          >
            {submitting ? 'Đang lưu...' : isEdit
              ? '💾 Cập nhật chuyến'
              : selectedReqIds.length > 0
                ? `✅ Xếp xe & Duyệt ${selectedReqIds.length} yêu cầu`
                : '+ Tạo chuyến xe'}
          </Button>
        </Box>
      </Box>

    </Page>
  );
}
