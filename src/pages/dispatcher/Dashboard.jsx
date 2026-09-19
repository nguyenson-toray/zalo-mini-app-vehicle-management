import { useState, useEffect, useRef } from 'react';
import { Box, Button, Input, Modal, Page, Select, Spinner, Tabs, Text, useNavigate, useSnackbar } from 'zmp-ui';
import { openDocument } from 'zmp-sdk/apis';
import { tripService, requestService, vehicleService } from '../../services/tripService';
import { authService } from '../../services/authService';
import { VEHICLE_STATUS_CONFIG, VEHICLES as VEHICLES_CONST } from '../../constants/vehicles';
import { COLORS } from '../../constants/color';
import TripCard from '../../components/TripCard';
import RequestCard from '../../components/RequestCard';
import AppHeader from '../../components/AppHeader';
import NotificationBell from '../../components/NotificationBell';
import { api } from '../../services/erpnextApi';
import { ERP_URL } from '../../services/erpnextConfig';

const { Tab } = Tabs;
const { Option } = Select;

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
const monthStart = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

export default function DispatcherDashboard() {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const user = authService.getCurrentUser();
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

  // ---- Reports tab state ----
  const [reportFilters, setReportFilters] = useState({
    startDate: monthStart(),
    endDate: todayStr,
    vehicle: '',
  });
  const [reportVehicleList, setReportVehicleList] = useState([]);
  const [reportTrips, setReportTrips] = useState([]);
  const [reportSummary, setReportSummary] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportUrl, setExportUrl] = useState(null);

  // ---- Effects ----
  useEffect(() => {
    if (!user) { navigate('/'); return; }
    loadData(selectedDate);
    loadReportVehicles();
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
      const { VEHICLES, DRIVERS } = await import('../../constants/vehicles');
      setAllVehicles(VEHICLES);
      setDrivers(DRIVERS);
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

  // ---- Reports ----
  const loadReportVehicles = async () => {
    const list = await vehicleService.getVehicles();
    setReportVehicleList(list);
  };

  const loadReport = async () => {
    setReportLoading(true);
    try {
      const { trips: rawTrips, summary: rawSummary } = await tripService.getTripReport(
        reportFilters.startDate, reportFilters.endDate, reportFilters.vehicle || undefined,
      );
      setReportTrips(rawTrips.filter(t => {
        const km = t.totalKm ?? (t.kmStart && t.kmEnd ? t.kmEnd - t.kmStart : 0);
        return t.status === 'completed' && km > 0;
      }));
      setReportSummary(rawSummary);
    } catch (e) { console.error(e); }
    finally { setReportLoading(false); }
  };

  const handleExport = async () => {
    setExporting(true);
    setExportUrl(null);
    try {
      const res = await api.downloadTripReportExcel(
        reportFilters.startDate, reportFilters.endDate, reportFilters.vehicle || undefined,
      );
      if (!res.success || !res.data?.url) { alert(res.error || 'Không thể tạo file từ server'); return; }
      const fileUrl = res.data.url.startsWith('http') ? res.data.url : `${ERP_URL}${res.data.url}`;
      try { await openDocument({ url: fileUrl, title: res.data.filename || 'Báo cáo xe', download: true }); }
      catch { setExportUrl(fileUrl); }
    } catch (e) { console.error(e); alert('Lỗi kết nối khi tạo file'); }
    finally { setExporting(false); }
  };

  const handleExportCsv = async () => {
    if (!reportTrips || reportTrips.length === 0) {
      alert('Không có dữ liệu để xuất');
      return;
    }

    setExporting(true);
    try {
      const XLSX = await import('xlsx');
      const rows = reportTrips.map((trip) => {
        const totalTripKm = trip.totalKm ?? (trip.kmStart && trip.kmEnd ? trip.kmEnd - trip.kmStart : 0);
        return {
          'Ngày': fmtDate(trip.date || trip.tripDate),
          'Xe': trip.vehicleName || trip.vehicle || '—',
          'Tài xế': trip.driverName || trip.driver || '—',
          'KM đầu': trip.kmStart ?? '',
          'KM cuối': trip.kmEnd ?? '',
          'Tổng KM': totalTripKm ?? '',
        };
      });

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, 'Trips');
      XLSX.writeFile(wb, `bao-cao-chuyen-xe-${todayFn()}.xlsx`);
    } catch (e) {
      console.error('handleExportCsv error:', e);
      alert('Lỗi khi xuất file Excel');
    } finally {
      setExporting(false);
    }
  };

  const kmByVehicle = reportSummary?.kmByVehicle
    ? Object.entries(reportSummary.kmByVehicle).map(([name, km]) => ({ name, km }))
    : [];
  const maxKm = Math.max(...kmByVehicle.map(v => v.km), 1);
  const rCompletedCount = reportSummary?.completed ?? reportTrips.filter(t => t.status === 'completed').length;
  const rTotalKm = reportSummary?.totalKm ?? reportTrips.reduce((s, t) => s + (t.totalKm || 0), 0);
  const rTotalCost = reportSummary?.totalAdditionalCost ?? 0;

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
        rightContent={<NotificationBell role="dispatcher" userId={user?.employeeId} />}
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
          <Box style={{ padding: '12px 16px', paddingBottom: 80 }}>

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
                    onClick={() => trip ? navigate(`/dispatcher/trip/${trip.id}`) : navigate('/dispatcher/vehicles')}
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
              <Box style={{ textAlign: 'center', padding: 20 }}><Spinner /></Box>
            ) : todayTrips.length === 0 ? (
              <Box style={{ textAlign: 'center', padding: 24, background: COLORS.BG_PAGE, borderRadius: 12 }}>
                <Text style={{ color: COLORS.TEXT_SECONDARY, fontSize: 14 }}>Không có chuyến nào</Text>
              </Box>
            ) : (
              todayTrips.map(trip => (
                <TripCard key={trip.id} trip={trip} vehicles={allVehicles} drivers={drivers} role="dispatcher" onAction={handleTripAction} />
              ))
            )}
          </Box>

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
              <Box style={{ textAlign: 'center', padding: 40 }}><Spinner /></Box>
            ) : pendingRequests.length === 0 ? (
              <Box style={{ textAlign: 'center', padding: '48px 20px' }}>
                <Text style={{ fontSize: 40, marginBottom: 8 }}>📭</Text>
                <Text style={{ color: COLORS.TEXT_SECONDARY, fontSize: 14 }}>Không có yêu cầu chờ duyệt</Text>
              </Box>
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
              background: 'white', padding: '12px 16px',
              boxShadow: COLORS.SHADOW_BOTTOM, zIndex: 99,
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <Box style={{ flex: 1 }}>
                <Text bold style={{ fontSize: 14, color: COLORS.TEXT }}>Đã chọn {selectedReqs.length} yêu cầu</Text>
              </Box>
              <Button onClick={() => setSelectedReqs([])}
                style={{ background: COLORS.BG_PAGE, color: COLORS.TEXT_SECONDARY, border: 'none', borderRadius: 8, fontSize: 13, padding: '8px 14px' }}>
                Bỏ chọn
              </Button>
              <Button onClick={() => {
                const selectedData = pendingRequests.filter(r => selectedReqs.includes(r.name || r.id));
                navigate('/dispatcher/trip/create', { state: { requestIds: selectedReqs, requests: selectedData } });
              }}
                style={{ background: COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, padding: '8px 14px' }}>
                {selectedReqs.length > 1 ? '🚗 Ghép chuyến' : '🚗 Tạo chuyến'}
              </Button>
            </Box>
          )}
        </Tab>

        {/* ======================== TAB: BÁO CÁO ======================== */}
        <Tab key="reports" label="Báo cáo">
          <Box style={{ padding: 14, paddingBottom: reportTrips.length > 0 ? 80 : 24 }}>
            {/* Filters */}
            <Box style={{ background: 'white', borderRadius: 14, padding: 14, marginBottom: 12, boxShadow: COLORS.SHADOW_CARD }}>
              <Text bold style={{ fontSize: 14, color: COLORS.TEXT, marginBottom: 12 }}>🔍 Bộ lọc</Text>
              <Box style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                <Box style={{ flex: 1 }}>
                  <Input label="Từ ngày" type="date" value={reportFilters.startDate}
                    onChange={(e) => setReportFilters(f => ({ ...f, startDate: e.target.value }))} />
                </Box>
                <Box style={{ flex: 1 }}>
                  <Input label="Đến ngày" type="date" value={reportFilters.endDate}
                    onChange={(e) => setReportFilters(f => ({ ...f, endDate: e.target.value }))} />
                </Box>
              </Box>
              <Box style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED, marginBottom: 4 }}>Xe</Text>
                <Select value={reportFilters.vehicle} onChange={(val) => setReportFilters(f => ({ ...f, vehicle: val || '' }))} placeholder="Tất cả xe" style={{ width: '100%' }}>
                  {reportVehicleList.map(v => {
                    const name = v.vehicleName || v.name;
                    const id = v.id || v.name;
                    return <Option key={id} value={id} title={name}>{name}{v.licensePlate ? ` • ${v.licensePlate}` : ''}</Option>;
                  })}
                </Select>
              </Box>
              <Button onClick={loadReport} disabled={reportLoading}
                style={{ width: '100%', height: 42, background: COLORS.PURPLE || COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600 }}>
                {reportLoading ? <Spinner /> : '🔍 Xem báo cáo'}
              </Button>
            </Box>

            {/* Summary */}
            <Box style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              {[
                { label: 'Chuyến HT', value: rCompletedCount, color: COLORS.PRIMARY, bg: COLORS.BG_PRIMARY },
                { label: 'Tổng KM', value: `${rTotalKm.toLocaleString('vi-VN')} km`, color: COLORS.SUCCESS, bg: COLORS.BG_SUCCESS },
                ...(rTotalCost > 0 ? [{ label: 'Chi phí PS', value: `${rTotalCost.toLocaleString('vi-VN')} ₫`, color: COLORS.WARNING, bg: COLORS.BG_WARNING }] : []),
              ].map(s => (
                <Box key={s.label} style={{ flex: 1, background: s.bg, borderRadius: 12, padding: '12px 8px', textAlign: 'center', border: `1px solid ${s.color}25` }}>
                  <Text bold style={{ fontSize: 18, color: s.color }}>{s.value}</Text>
                  <Text style={{ fontSize: 10, color: COLORS.TEXT_MUTED, marginTop: 2 }}>{s.label}</Text>
                </Box>
              ))}
            </Box>

            {/* KM chart */}
            {kmByVehicle.length > 0 && (
              <Box style={{ background: 'white', borderRadius: 14, padding: 14, marginBottom: 12, boxShadow: COLORS.SHADOW_CARD }}>
                <Text bold style={{ fontSize: 14, color: COLORS.TEXT, marginBottom: 12 }}>📊 KM theo xe</Text>
                {kmByVehicle.map(v => (
                  <Box key={v.name} style={{ marginBottom: 12 }}>
                    <Box style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={{ fontSize: 13, color: COLORS.TEXT }}>{v.name}</Text>
                      <Text bold style={{ fontSize: 13, color: COLORS.PRIMARY }}>{v.km.toLocaleString('vi-VN')} km</Text>
                    </Box>
                    <Box style={{ background: COLORS.BG_MUTED, borderRadius: 6, height: 10, overflow: 'hidden' }}>
                      <Box style={{ width: `${(v.km / maxKm) * 100}%`, height: '100%', background: COLORS.HEADER_GRADIENT, borderRadius: 6, minWidth: v.km > 0 ? 4 : 0, transition: 'width 0.3s ease' }} />
                    </Box>
                  </Box>
                ))}
              </Box>
            )}

            {/* Trip table */}
            {reportTrips.length > 0 && (
              <Box style={{ background: 'white', borderRadius: 14, padding: 14, marginBottom: 12, boxShadow: COLORS.SHADOW_CARD }}>
                <Text bold style={{ fontSize: 14, color: COLORS.TEXT, marginBottom: 12 }}>📋 Danh sách chuyến ({reportTrips.length})</Text>
                <Box style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: COLORS.BG_MUTED }}>
                        {['Ngày', 'Xe', 'Tài xế', 'KM đầu', 'KM cuối', 'Tổng KM'].map(h => (
                          <th key={h} style={{ padding: '8px 6px', textAlign: 'left', color: COLORS.TEXT_MUTED, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {reportTrips.map((trip, i) => {
                        const totalTripKm = trip.totalKm ?? (trip.kmStart && trip.kmEnd ? trip.kmEnd - trip.kmStart : null);
                        return (
                          <tr key={trip.id || trip.name} style={{ borderBottom: `1px solid ${COLORS.BORDER_LIGHT}`, background: i % 2 === 0 ? 'white' : COLORS.BG_LIGHT }}>
                            <td style={{ padding: '7px 6px', color: COLORS.TEXT, whiteSpace: 'nowrap' }}>{fmtDate(trip.date || trip.tripDate)}</td>
                            <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.vehicleName || '—'}</td>
                            <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.driverName || '—'}</td>
                            <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.kmStart?.toLocaleString('vi-VN') || '—'}</td>
                            <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.kmEnd?.toLocaleString('vi-VN') || '—'}</td>
                            <td style={{ padding: '7px 6px', color: COLORS.PRIMARY, fontWeight: 600 }}>{totalTripKm != null ? totalTripKm.toLocaleString('vi-VN') : '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </Box>
              </Box>
            )}

            {reportTrips.length === 0 && !reportLoading && (
              <Box style={{ textAlign: 'center', padding: '40px 0' }}>
                <Text style={{ fontSize: 40 }}>📭</Text>
                <Text style={{ color: COLORS.TEXT_MUTED, fontSize: 14, marginTop: 8 }}>Không có dữ liệu trong khoảng thời gian này</Text>
              </Box>
            )}

            {exportUrl && (
              <Box style={{ background: COLORS.BG_PAGE, borderRadius: 10, padding: '12px 14px', border: `1.5px dashed ${COLORS.SUCCESS}` }}>
                <Text style={{ fontSize: 12, color: COLORS.TEXT_SECONDARY, marginBottom: 6 }}>📎 File đã tạo — copy link và mở trong trình duyệt:</Text>
                <Box style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <Text style={{ fontSize: 11, color: COLORS.PRIMARY, wordBreak: 'break-all', flex: 1, background: 'white', padding: '6px 8px', borderRadius: 6, border: `1px solid ${COLORS.BORDER}` }}>{exportUrl}</Text>
                  <Button size="small" onClick={() => { navigator.clipboard?.writeText(exportUrl).then(() => alert('Đã copy link!')).catch(() => alert('Copy thủ công: ' + exportUrl)); }}
                    style={{ background: COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: 8, padding: '8px 10px', flexShrink: 0, fontSize: 12 }}>Copy</Button>
                </Box>
              </Box>
            )}
          </Box>

          {/* Fixed export button */}
          {reportTrips.length > 0 && (
            <Box style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '10px 16px', background: 'white', boxShadow: COLORS.SHADOW_BOTTOM, zIndex: 99 }}>
              <Button onClick={handleExportCsv} disabled={exporting}
                style={{ width: '100%', height: 48, background: COLORS.SUCCESS, color: 'white', border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 600 }}>
                {exporting ? '⏳ Đang tạo file...' : '📥 Tải Excel (.xlsx)'}
              </Button>
            </Box>
          )}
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
    </Page>
  );
}
