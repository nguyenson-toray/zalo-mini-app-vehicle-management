import { useState, useEffect, useRef } from 'react';
import { Box, Button, Input, Modal, Page, Sheet, Tabs, Text, useNavigate, useSnackbar } from 'zmp-ui';
import { openChat } from 'zmp-sdk/apis';
import { tripService, requestService, vehicleService } from '../../services/tripService';
import { authService } from '../../services/authService';

import { VEHICLE_STATUS_CONFIG, VEHICLES as VEHICLES_CONST } from '../../constants/vehicles';
import { COLORS } from '../../constants/color';
import TripCard from '../../components/TripCard';
import RequestCard from '../../components/RequestCard';
import AppHeader from '../../components/AppHeader';
import ReportsTab from '../../components/ReportsTab';
import { SkeletonList } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import PullToRefresh from '../../components/PullToRefresh';
import RegisterButton from '../../components/RegisterButton';
import LegalLinks from '../../components/LegalLinks';
import useZaloId from '../../hooks/useZaloId';

const { Tab } = Tabs;

const VEHICLE_IMAGE_MAP = Object.fromEntries(VEHICLES_CONST.map(v => [v.name, v.image]));

const fmtDate = (d) => {
  if (!d) return '';
  const p = d.split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
};

const todayFn = () => new Date().toISOString().split('T')[0];
const yesterdayFn = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
};

export default function DispatcherDashboard() {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const user = authService.getCurrentUser();
  const zaloUserId = useZaloId();
  const todayStr = todayFn();

  // ---- Shared state ----
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [vehicles, setVehicles] = useState([]);
  const [allVehicles, setAllVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [todayTrips, setTodayTrips] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [warnings, setWarnings] = useState([]);
  const timerRef = useRef(null);

  // ---- Pending tab state ----
  const [selectedReqs, setSelectedReqs] = useState([]);
  const [rejectModal, setRejectModal] = useState({ open: false, requestId: null });
  const [rejectReason, setRejectReason] = useState('');
  const [assignSheet, setAssignSheet] = useState(false);
  const [confirmAssign, setConfirmAssign] = useState(null); // trip object to confirm
  const [notifyModal, setNotifyModal] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const notifyDone = useRef(false);

  const handleNotifyDriver = async () => {
    if (!notifyModal || notifyDone.current) return;
    notifyDone.current = true;
    try { await openChat({ type: 'user', id: String(notifyModal.targetId), message: notifyModal.message }); } catch (_) {}
    setNotifyModal(null);
  };

  useEffect(() => {
    if (!notifyModal) { setCountdown(0); notifyDone.current = false; return; }
    setCountdown(6);
    const timer = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { clearInterval(timer); return 0; }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [!!notifyModal]);

  useEffect(() => {
    if (notifyModal && countdown === 0 && !notifyDone.current) handleNotifyDriver();
  }, [countdown]);

  // ---- Effects ----
  useEffect(() => {
    if (!user) { navigate('/'); return; }
    loadData(selectedDate);
    checkWarnings();
    timerRef.current = setInterval(() => loadData(selectedDate), 30000);
    return () => clearInterval(timerRef.current);
  }, [selectedDate]);

  const isToday = selectedDate === todayStr;

  // ---- Data loading ----
  const loadData = async (date) => {
    try {
      const [vehicleData, trips, requests] = await Promise.all([
        vehicleService.getVehicleStatus(),
        tripService.getAllTrips({ startDate: date, endDate: date }),
        requestService.getRequests('pending'),
      ]);
      const { VEHICLES } = await import('../../constants/vehicles');
      setAllVehicles(VEHICLES);
      // Driver list từ server (get_drivers) — shape giữ nguyên
      const driverList = await authService.getDriverList();
      setDrivers(driverList);
      const vList = vehicleData.length > 0 ? vehicleData : VEHICLES;
      setVehicles(vList.slice(0, 3));
      setTodayTrips(trips.sort((a, b) => (a.departTime || '').localeCompare(b.departTime || '')));
      setPendingRequests(requests);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const checkWarnings = async () => {
    try {
      const yesterday = yesterdayFn();
      const oldTrips = await tripService.getAllTrips({ startDate: yesterday, endDate: yesterday });
      setWarnings(oldTrips.filter(t =>
        t.status === 'scheduled' || t.status === 'confirmed' || t.status === 'in_progress'
      ));
    } catch (e) { console.error(e); }
  };

  const handleTripAction = async (action, trip) => {
    if (action === 'cancel') {
      await tripService.cancelTrip(trip.id, 'Hủy bởi điều hành');
      loadData(selectedDate);
    } else if (action === 'recreate') {
      navigate(`/dispatcher/trip/create`, { state: { fromTrip: trip } });
    }
  };

  // ---- Pending requests handlers ----
  const toggleReqSelect = (id) => {
    setSelectedReqs(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleReject = (req) => {
    setRejectModal({ open: true, requestId: req.id });
    setRejectReason('');
  };

  const confirmReject = async () => {
    if (!rejectReason.trim()) {
      openSnackbar({ text: 'Vui lòng nhập lý do', type: 'error', duration: 2000 });
      return;
    }
    const result = await requestService.rejectRequest(rejectModal.requestId, rejectReason);
    if (result.success) {
      openSnackbar({ text: 'Đã từ chối yêu cầu', type: 'success', duration: 2000 });
      setRejectModal({ open: false, requestId: null });
      loadData(selectedDate);
    }
  };

  // Chuyến chưa chạy, có thể gom yêu cầu vào
  const assignableTrips = todayTrips.filter(t => t.status === 'scheduled' || t.status === 'confirmed');

  const handlePickTrip = (trip) => {
    setAssignSheet(false);
    setConfirmAssign(trip);
  };

  const handleConfirmAssign = async () => {
    if (!confirmAssign) return;
    const tripId = confirmAssign.id || confirmAssign.name;
    const tripSnapshot = { ...confirmAssign }; // lưu trước khi clear
    const reqSnapshot = [...selectedReqs];
    setConfirmAssign(null);
    let allOk = true;
    for (const reqId of reqSnapshot) {
      const res = await requestService.assignRequestToTrip(reqId, tripId);
      if (!res.success) { allOk = false; openSnackbar({ text: res.error || 'Lỗi gom chuyến', type: 'error', duration: 2500 }); break; }
    }
    if (allOk) {
      openSnackbar({ text: `Đã gom ${reqSnapshot.length} yêu cầu vào chuyến`, type: 'success', duration: 2000 });
      const driverOaId = tripSnapshot.driverZaloIdByOa || tripSnapshot.driver_zalo_id_by_oa;
      if (driverOaId) {
        const reqNames = pendingRequests
          .filter(r => reqSnapshot.includes(r.name || r.id))
          .map(r => r.employeeName || '?').filter(Boolean).join(', ');
        const msg = `Gom thêm vào chuyến ${tripSnapshot.departTime || ''}\n${tripSnapshot.fromLocation || ''} → ${tripSnapshot.toLocation || ''}\nHK thêm: ${reqNames || '?'}`;
        setNotifyModal({ recipient: tripSnapshot.driverName || 'Tài xế', message: msg, targetId: driverOaId });
      }
      setSelectedReqs([]);
      loadData(selectedDate);
    }
  };

  const handleReopen = async (req) => {
    const result = await requestService.reopenRequest?.(req.id);
    if (result?.success) {
      openSnackbar({ text: 'Đã mở lại yêu cầu', type: 'success', duration: 2000 });
      loadData(selectedDate);
    } else {
      openSnackbar({ text: 'Không thể mở lại', type: 'error', duration: 2000 });
    }
  };

  // ---- KPIs ----
  const scheduledCount = todayTrips.filter(t => t.status === 'scheduled' || t.status === 'confirmed').length;
  const inProgressCount = todayTrips.filter(t => t.status === 'in_progress').length;
  const completedCount = todayTrips.filter(t => t.status === 'completed').length;

  const kpis = [
    { label: 'Chờ duyệt', value: pendingRequests.length, color: COLORS.WARNING, bg: COLORS.BG_WARNING, icon: '⏳' },
    { label: 'Đã xếp xe', value: scheduledCount, color: COLORS.PRIMARY, bg: COLORS.BG_PRIMARY, icon: '📅' },
    { label: 'Đang chạy', value: inProgressCount, color: COLORS.SUCCESS, bg: COLORS.BG_SUCCESS, icon: '🚗' },
    { label: 'Hoàn thành', value: completedCount, color: COLORS.TEXT_SECONDARY, bg: COLORS.BG_PAGE, icon: '🏁' },
  ];

  // ---- Vehicle status helpers ----
  const getVehicleTripInfo = (v) => {
    const vid = v.id || v.name;
    const vName = v.vehicleName || v.name;
    const match = (t) => String(t.vehicleId) === String(vid) || t.vehicleName === vName;

    const inProgressTrip = todayTrips.find(t => t.status === 'in_progress' && match(t));
    if (inProgressTrip || v.status === 'in_trip') {
      return {
        cfg: { label: 'Đang chạy', color: COLORS.SUCCESS, icon: '🚗' },
        trip: inProgressTrip,
        tripLabel: inProgressTrip ? `${inProgressTrip.toLocation || inProgressTrip.tripName || ''}` : 'Đang chạy',
      };
    }
    const scheduledTrip = todayTrips.find(t => (t.status === 'scheduled' || t.status === 'confirmed') && match(t));
    if (scheduledTrip) {
      return {
        cfg: { label: 'Đã xếp', color: COLORS.PRIMARY, icon: '📅' },
        trip: scheduledTrip,
        tripLabel: `${scheduledTrip.departTime || ''} ${scheduledTrip.toLocation || ''}`.trim(),
      };
    }
    return { cfg: VEHICLE_STATUS_CONFIG[v.status] || VEHICLE_STATUS_CONFIG.available, trip: null, tripLabel: null };
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        subtitle="QUẢN LÝ XE - TIQN"
        userName={user?.name || 'Quản lý'}
        roleLabel="Điều hành"
        userId={zaloUserId}
        userPhone={user?.phone}
        userAvatar={user?.avatarUrl || user?.avatar}
        userZaloAvatar={user?.zaloAvatar}
        userInitials={user?.initials}
        userEmployee={user?.employee}
        onCopyId={() => openSnackbar({ text: 'Đã copy ID!', type: 'success', duration: 1500 })}
      >
        <div className="header-date-input">
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => { setSelectedDate(e.target.value); setLoading(true); }}
          />
        </div>
      </AppHeader>

      <Tabs id="dispatcher-tabs" scrollable>
        {/* ======================== TAB: TRANG CHỦ ======================== */}
        <Tab key="home" label="Trang chủ">
          <PullToRefresh onRefresh={() => loadData(selectedDate)}>
          <Box style={{ padding: '12px 16px', paddingBottom: 80 }}>
            <LegalLinks />
            <RegisterButton onDone={() => loadData(selectedDate)} />

            {/* Warning banner */}
            {warnings.length > 0 && (
              <Box style={{
                background: COLORS.BG_WARNING, borderRadius: 12, padding: '10px 14px',
                marginBottom: 12, border: `1px solid ${COLORS.WARNING}40`,
              }}>
                <Text bold style={{ fontSize: 13, color: COLORS.WARNING, marginBottom: 4 }}>
                  ⚠️ Có {warnings.length} chuyến hôm qua chưa hoàn thành
                </Text>
                {warnings.slice(0, 3).map(w => (
                  <Box key={w.id} onClick={() => navigate(`/dispatcher/trip/${w.id}`)}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, cursor: 'pointer' }}>
                    <Text style={{ fontSize: 12, color: COLORS.TEXT_SECONDARY }}>
                      • {w.vehicleName || 'Xe ?'} → {w.toLocation || '?'} ({w.status === 'in_progress' ? 'Đang chạy' : 'Đã xếp'})
                    </Text>
                  </Box>
                ))}
              </Box>
            )}

            {/* KPIs */}
            <Box style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
              {kpis.map(k => (
                <Box key={k.label} style={{
                  background: k.bg, borderRadius: 12, padding: '10px 4px',
                  textAlign: 'center', border: `1px solid ${k.color}30`,
                }}>
                  <Text style={{ fontSize: 16 }}>{k.icon}</Text>
                  <Text bold style={{ fontSize: 20, color: k.color }}>{k.value}</Text>
                  <Text style={{ fontSize: 11, color: COLORS.TEXT_SECONDARY }}>{k.label}</Text>
                </Box>
              ))}
            </Box>

            {/* Vehicle strip — scrollable */}
            <Box style={{ display: 'flex', gap: 8, marginBottom: 14, overflowX: 'auto', paddingBottom: 2 }}>
              {vehicles.map(v => {
                const vid = v.id || v.name;
                const vName = v.vehicleName || v.name;
                const { cfg, trip, tripLabel } = getVehicleTripInfo(v);
                const imgSrc = VEHICLE_IMAGE_MAP[vName] || v.image;
                return (
                  <Box key={vid}
                    onClick={() => trip && navigate(`/dispatcher/trip/${trip.id}`)}
                    style={{ flex: '1 0 0', minWidth: 90, background: 'white', borderRadius: 12, boxShadow: COLORS.SHADOW_CARD, overflow: 'hidden', border: `1px solid ${cfg.color}40`, cursor: 'pointer' }}>
                    <Box style={{ position: 'relative', height: 60, background: COLORS.BG_PAGE, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 24 }}>🚌</Text>
                      {imgSrc && <img src={imgSrc} alt={vName} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }} onError={e => { e.target.style.display = 'none'; }} />}
                      <Box style={{ position: 'absolute', top: 4, right: 4, width: 10, height: 10, borderRadius: '50%', background: cfg.color, border: '2px solid white' }} />
                    </Box>
                    <Box style={{ padding: '5px 6px' }}>
                      <Text bold style={{ fontSize: 11, color: COLORS.TEXT }}>{vName}</Text>
                      <Text style={{ fontSize: 10, color: COLORS.TEXT_MUTED }}>{v.licensePlate || v.plate || ''}</Text>
                      <Text style={{ fontSize: 10, color: cfg.color, fontWeight: 600, lineHeight: '13px' }}>{tripLabel || cfg.label}</Text>
                    </Box>
                  </Box>
                );
              })}
            </Box>

            {/* Trip list header */}
            <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text bold style={{ fontSize: 15, color: COLORS.TEXT }}>
                📋 {isToday ? 'Chuyến hôm nay' : `Chuyến ${fmtDate(selectedDate)}`} ({todayTrips.length})
              </Text>
              <Text onClick={() => navigate('/dispatcher/trips')} style={{ fontSize: 13, color: COLORS.PRIMARY, cursor: 'pointer' }}>Xem tất cả</Text>
            </Box>

            {loading ? (
              <SkeletonList count={3} />
            ) : todayTrips.length === 0 ? (
              <EmptyState type="noTrips" />
            ) : (
              todayTrips.map(trip => (
                <TripCard key={trip.id} trip={trip} vehicles={allVehicles} drivers={drivers} role="dispatcher" onAction={handleTripAction} />
              ))
            )}
          </Box>
          </PullToRefresh>
        </Tab>

        {/* ======================== TAB: TẠO CHUYẾN ======================== */}
        <Tab key="pending" label={`Tạo chuyến${pendingRequests.length > 0 ? ` (${pendingRequests.length})` : ''}`}>
          <Box style={{ padding: '12px 16px', paddingBottom: 80 }}>

            {/* "Tạo chuyến mới" button — always visible when nothing selected */}
            {selectedReqs.length === 0 && (
              <Button
                onClick={() => navigate('/dispatcher/trip/create')}
                style={{
                  width: '100%', height: 48, background: COLORS.PRIMARY, color: 'white',
                  border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 600, marginBottom: 16,
                }}
              >
                ➕ Tạo chuyến mới
              </Button>
            )}

            {/* Guide text */}
            {pendingRequests.length > 0 && selectedReqs.length === 0 && (
              <Box style={{ background: COLORS.BG_PRIMARY, borderRadius: 10, padding: '10px 14px', marginBottom: 12 }}>
                <Text style={{ fontSize: 13, color: COLORS.PRIMARY }}>
                  💡 Hoặc chọn yêu cầu bên dưới để tạo chuyến từ yêu cầu có sẵn.
                </Text>
              </Box>
            )}

            {loading ? (
              <SkeletonList count={3} lines={2} />
            ) : pendingRequests.length === 0 ? (
              <EmptyState type="noRequests" title="Không có yêu cầu chờ duyệt" />
            ) : (
              pendingRequests.map(req => {
                const reqKey = req.name || req.id;
                const isSelected = selectedReqs.includes(reqKey);
                return (
                  <Box
                    key={reqKey}
                    onClick={() => toggleReqSelect(req.name || req.id)}
                    style={{
                      border: `1px solid ${isSelected ? COLORS.SUCCESS : COLORS.BG_PAGE}`,
                      position: 'relative',
                      borderRadius: 14,
                      marginBottom: 10,
                      // background: isSelected ? COLORS.BG_SUCCESS : 'white',
                      boxShadow: isSelected ? '0 2px 12px rgba(0,200,83,0.15)' : COLORS.SHADOW_CARD,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {isSelected && (
                      <Box style={{
                        position: 'absolute', top: 8, right: 8, zIndex: 3,
                        width: 24, height: 24, borderRadius: '50%',
                        background: COLORS.SUCCESS, display: 'flex',
                        alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Text style={{ color: 'white', fontSize: 14, fontWeight: 700 }}>✓</Text>
                      </Box>
                    )}
                    <RequestCard
                      request={req}
                      onReject={handleReject}
                      onReopen={handleReopen}
                      showActions={!isSelected}
                      hideBorderLeft
                      selected={isSelected}
                    />
                  </Box>
                );
              })
            )}
          </Box>

          {/* Bottom action bar */}
          {selectedReqs.length > 0 && (
            <Box style={{
              position: 'fixed', bottom: 0, left: 0, right: 0,
              background: 'white', padding: '10px 16px',
              boxShadow: COLORS.SHADOW_BOTTOM, zIndex: 99,
            }}>
              <Box style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text bold style={{ fontSize: 14, color: COLORS.TEXT }}>Đã chọn {selectedReqs.length} yêu cầu</Text>
                <Text onClick={() => setSelectedReqs([])}
                  style={{ fontSize: 13, color: COLORS.TEXT_MUTED, cursor: 'pointer' }}>
                  Bỏ chọn
                </Text>
              </Box>
              <Box style={{ display: 'flex', gap: 8 }}>
                {assignableTrips.length > 0 && (
                  <Button onClick={() => setAssignSheet(true)}
                    style={{ flex: 1, height: 42, background: COLORS.SUCCESS, color: 'white', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 600 }}>
                    📋 Gom chuyến
                  </Button>
                )}
                <Button onClick={() => {
                  const selectedData = pendingRequests.filter(r => selectedReqs.includes(r.name || r.id));
                  navigate('/dispatcher/trip/create', { state: { requestIds: selectedReqs, requests: selectedData } });
                }}
                  style={{ flex: 1, height: 42, background: COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 600 }}>
                  {selectedReqs.length > 1 ? '🚗 Ghép chuyến mới' : '🚗 Tạo chuyến'}
                </Button>
              </Box>
            </Box>
          )}
        </Tab>

        {/* ======================== TAB: BÁO CÁO ======================== */}
        <Tab key="reports" label="Báo cáo">
          <ReportsTab />
        </Tab>
      </Tabs>

      {/* Reject Modal */}
      <Modal
        visible={rejectModal.open}
        title="Từ chối yêu cầu"
        // description="Vui lòng nhập lý do từ chối để người yêu cầu biết."
        onClose={() => setRejectModal({ open: false, requestId: null })}
        actions={[
          {
            text: 'Hủy',
            close: true,
          },
          {
            text: 'Từ chối',
            highLight: true,
            close: false,
            onClick: confirmReject,
          },
        ]}
      >
        <Box style={{ padding: '0 5px 5px' }}>
          <textarea
            placeholder="Nhập lý do từ chối...(Không bắt buộc, tối đa 200 ký tự)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={5}
            maxLength={200}
            style={{
              width: '100%', padding: '10px 12px', borderRadius: 10,
              border: `1.5px solid ${COLORS.BORDER}`, fontSize: 14, fontFamily: 'inherit',
              resize: 'none', boxSizing: 'border-box', outline: 'none',
            }}
          />
        </Box>
      </Modal>

      {/* Assign to existing trip Sheet */}
      <Sheet
        visible={assignSheet}
        onClose={() => setAssignSheet(false)}
        title="Gom vào chuyến có sẵn"
        height={500}
        swipeToClose
      >
        <Box style={{ padding: '0 16px 8px' }}>
          {/* Yêu cầu đang chọn */}
          <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED, marginBottom: 6 }}>Yêu cầu đã chọn ({selectedReqs.length})</Text>
          {pendingRequests.filter(r => selectedReqs.includes(r.name || r.id)).map(req => (
            <Box key={req.id} style={{ background: COLORS.BG_PRIMARY, borderRadius: 8, padding: '6px 10px', marginBottom: 4 }}>
              <Text style={{ fontSize: 13, color: COLORS.TEXT }}>
                👤 {req.employeeName || '?'} — {req.fromLocation} → {req.toLocation}
              </Text>
            </Box>
          ))}
          <Box style={{ borderBottom: `1px solid ${COLORS.BORDER}`, margin: '10px 0' }} />
          <Text bold style={{ fontSize: 14, color: COLORS.TEXT, marginBottom: 8 }}>Chọn chuyến để gom</Text>
        </Box>
        {assignableTrips.length === 0 ? (
          <Box style={{ textAlign: 'center', padding: '24px 0' }}>
            <Text style={{ color: COLORS.TEXT_SECONDARY, fontSize: 14 }}>Không có chuyến nào đang chờ chạy</Text>
          </Box>
        ) : (
          <Box style={{ padding: '0 16px' }}>
            {assignableTrips.map(trip => {
              const pax = Array.isArray(trip.passengers) ? trip.passengers : [];
              return (
                <Box
                  key={trip.id}
                  onClick={() => handlePickTrip(trip)}
                  style={{
                    background: 'white', borderRadius: 12, padding: '12px',
                    marginBottom: 8, border: `1px solid ${COLORS.BORDER}`, cursor: 'pointer',
                  }}
                >
                  <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <Text bold style={{ fontSize: 14, color: COLORS.TEXT }}>
                      ⏰ {trip.departTime || '—'} • {trip.vehicleName || trip.vehicle || '?'} {trip.licensePlate ? `• ${trip.licensePlate}` : ''}
                    </Text>
                    <Text style={{ fontSize: 18, color: COLORS.PRIMARY }}>›</Text>
                  </Box>
                  <Text style={{ fontSize: 13, color: COLORS.TEXT_SECONDARY, marginBottom: 2 }}>
                    📍 {trip.fromLocation || '?'} → {trip.toLocation || '?'}
                  </Text>
                  {trip.purpose && (
                    <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED }}>📝 {trip.purpose}</Text>
                  )}
                  {pax.length > 0 && (
                    <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED, marginTop: 2 }}>
                      👥 {pax.map(p => p.passengerName || p.passenger_name || '?').join(', ')}
                    </Text>
                  )}
                </Box>
              );
            })}
          </Box>
        )}
      </Sheet>

      {/* Confirm assign Modal */}
      <Modal
        visible={!!confirmAssign}
        title="Xác nhận gom chuyến"
        onClose={() => setConfirmAssign(null)}
        actions={[
          { text: 'Hủy', close: true },
          { text: '✅ Xác nhận gom', highLight: true, onClick: handleConfirmAssign },
        ]}
      >
        {confirmAssign && (
          <Box style={{ padding: '0 4px' }}>
            <Text style={{ fontSize: 13, color: COLORS.TEXT_SECONDARY, marginBottom: 8 }}>
              Gom <strong>{selectedReqs.length}</strong> yêu cầu vào chuyến:
            </Text>
            <Box style={{ background: COLORS.BG_PRIMARY, borderRadius: 10, padding: '10px 12px' }}>
              <Text bold style={{ fontSize: 14, color: COLORS.TEXT }}>
                ⏰ {confirmAssign.departTime || '—'} • {confirmAssign.vehicleName || confirmAssign.vehicle || '?'}
              </Text>
              <Text style={{ fontSize: 13, color: COLORS.TEXT_SECONDARY }}>
                📍 {confirmAssign.fromLocation || '?'} → {confirmAssign.toLocation || '?'}
              </Text>
            </Box>
          </Box>
        )}
      </Modal>

      {/* Nhắn tin cho tài xế sau gom chuyến */}
      <Modal
        visible={!!notifyModal}
        title="📩 Nhắn tin cho tài xế"
        onClose={() => {}}
        actions={[
          {
            text: countdown > 0 ? `💬 Nhắn tin ngay (${countdown}s)` : '💬 Đang mở chat...',
            highLight: true,
            close: false,
            onClick: handleNotifyDriver,
          },
        ]}
      >
        {notifyModal && (
          <Box style={{ padding: '0 4px' }}>
            <Text style={{ fontSize: 13, color: COLORS.TEXT_SECONDARY, marginBottom: 6 }}>
              Người nhận: <strong>{notifyModal.recipient}</strong>
            </Text>
            <Box style={{ background: COLORS.BG_PAGE, borderRadius: 10, padding: '10px 12px' }}>
              <Text style={{ fontSize: 13, color: COLORS.TEXT, whiteSpace: 'pre-line' }}>
                {notifyModal.message}
              </Text>
            </Box>
          </Box>
        )}
      </Modal>
    </Page>
  );
}
