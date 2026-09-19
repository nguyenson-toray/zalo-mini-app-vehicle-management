import { useState, useEffect } from 'react';
import { Box, Button, Page, Spinner, Text, useNavigate } from 'zmp-ui';
import { tripService, requestService, vehicleService } from '../../services/tripService';
import { authService } from '../../services/authService';
import { VEHICLE_STATUS_CONFIG } from '../../constants/vehicles';
import AppHeader from '../../components/AppHeader';
import { COLORS } from '../../constants/color';

const fmt = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', { timeStyle: 'short' });
};

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, inProgress: 0, completed: 0, cancelled: 0, pending: 0 });
  const [activeTrips, setActiveTrips] = useState([]);   // in_progress only
  const [vehicles, setVehicles] = useState([]);

  useEffect(() => {
    if (!user) { navigate('/'); return; }
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, tripsData, vehicleData, pendingReqs] = await Promise.all([
        tripService.getTodayStats(),
        tripService.getTodayTrips(),
        vehicleService.getVehicleStatus(),
        requestService.getRequests('pending'),
      ]);
      setStats({ ...statsData, pending: pendingReqs.length });
      setActiveTrips(tripsData.filter(t => t.status === 'in_progress'));
      setVehicles(vehicleData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const todayStr = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric'
  });

  const kpis = [
    { label: 'Hôm nay',    value: stats.total,      color: COLORS.PRIMARY, bg: COLORS.BG_PRIMARY, icon: '📅' },
    { label: 'Đang chạy',  value: stats.inProgress, color: COLORS.SUCCESS, bg: COLORS.BG_SUCCESS, icon: '🚗' },
    { label: 'Hoàn thành', value: stats.completed,  color: COLORS.TEXT_MUTED,    bg: COLORS.BG_MUTED, icon: '🏁' },
    { label: 'Chờ duyệt',  value: stats.pending,    color: COLORS.WARNING, bg: COLORS.BG_WARNING, icon: '⏳' },
  ];

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        subtitle="Quản lý"
        title={user?.name || 'Manager'}
      />

      <Box style={{ padding: '14px', paddingBottom: '30px' }}>

        {/* Date */}
        <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginBottom: '14px', textTransform: 'capitalize' }}>
          📆 {todayStr}
        </Text>

        {/* KPI row */}
        <Box style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '18px' }}>
          {kpis.map(k => (
            <Box key={k.label} style={{
              background: k.bg, borderRadius: '12px', padding: '10px 4px',
              textAlign: 'center', border: `1px solid ${k.color}20`,
            }}>
              <Text style={{ fontSize: '16px' }}>{k.icon}</Text>
              <Text bold style={{ fontSize: '22px', color: k.color, lineHeight: 1.1 }}>{k.value}</Text>
              <Text style={{ fontSize: '10px', color: COLORS.TEXT_SECONDARY, marginTop: '2px' }}>{k.label}</Text>
            </Box>
          ))}
        </Box>

        {/* Active trips — chỉ hiện đang chạy, không lặp lại KPI */}
        <Box style={{ marginBottom: '18px' }}>
          <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT }}>
              🚗 Đang chạy {activeTrips.length > 0 ? `(${activeTrips.length})` : ''}
            </Text>
            <Text
              onClick={loadData}
              style={{ fontSize: '12px', color: COLORS.PRIMARY, cursor: 'pointer' }}
            >
              🔄 Làm mới
            </Text>
          </Box>

          {loading ? (
            <Box style={{ textAlign: 'center', padding: '20px' }}><Spinner /></Box>
          ) : activeTrips.length === 0 ? (
            <Box style={{ background: COLORS.BG_LIGHT, borderRadius: '12px', padding: '20px', textAlign: 'center' }}>
              <Text style={{ color: COLORS.TEXT_MUTED, fontSize: '13px' }}>Không có chuyến nào đang chạy</Text>
            </Box>
          ) : (
            activeTrips.map(trip => (
              <Box key={trip.id} style={{
                background: 'white', borderRadius: '12px', padding: '12px 14px',
                marginBottom: '8px', boxShadow: COLORS.SHADOW_CARD,
                borderLeft: `4px solid ${COLORS.SUCCESS}`,
              }}>
                <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box style={{ flex: 1, minWidth: 0 }}>
                    <Text bold style={{ fontSize: '13px', color: COLORS.TEXT, marginBottom: '4px' }}>
                      {trip.vehicleName || trip.vehicleId || '?'} — {trip.driverName || trip.driverId || '?'}
                    </Text>
                    <Text style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY }}>
                      {trip.fromLocation} → {trip.toLocation}
                    </Text>
                  </Box>
                  <Box style={{ textAlign: 'right', flexShrink: 0, marginLeft: 10 }}>
                    <Text style={{ fontSize: '11px', color: COLORS.SUCCESS, fontWeight: 600 }}>🕐 Bắt đầu</Text>
                    <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>{fmt(trip.checkinTime)}</Text>
                  </Box>
                </Box>
              </Box>
            ))
          )}
        </Box>

        {/* Vehicle snapshot */}
        <Box style={{ marginBottom: '18px' }}>
          <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '10px' }}>🚙 Trạng thái xe</Text>
          <Box style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
            {vehicles.length === 0 ? (
              <Text style={{ fontSize: '13px', color: COLORS.TEXT_MUTED }}>—</Text>
            ) : vehicles.map(v => {
              const cfg = VEHICLE_STATUS_CONFIG[v.status] || VEHICLE_STATUS_CONFIG.available;
              return (
                <Box key={v.id || v.name} style={{
                  background: 'white', borderRadius: '12px', padding: '10px 12px',
                  minWidth: '90px', flexShrink: 0,
                  boxShadow: COLORS.SHADOW_CARD,
                  border: `2px solid ${cfg.color}35`,
                  textAlign: 'center',
                }}>
                  <Text style={{ fontSize: '18px' }}>{cfg.icon}</Text>
                  <Text bold style={{ fontSize: '12px', color: COLORS.TEXT, marginTop: '3px' }}>
                    {v.vehicleName || v.name}
                  </Text>
                  <Text style={{ fontSize: '10px', color: cfg.color, fontWeight: 600 }}>{cfg.label}</Text>
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Quick links */}
        <Box style={{ display: 'flex', gap: '10px' }}>
          <Button
            onClick={() => navigate('/dispatcher/reports')}
            style={{
              flex: 1, height: '46px',
              background: COLORS.BG_PURPLE, color: COLORS.PURPLE,
              border: `1.5px solid ${COLORS.PURPLE}40`, borderRadius: '12px',
              fontSize: '14px', fontWeight: 600,
            }}
          >
            📊 Báo cáo
          </Button>
          <Button
            onClick={() => navigate('/dispatcher/trips')}
            style={{
              flex: 1, height: '46px',
              background: COLORS.BG_PRIMARY, color: COLORS.PRIMARY,
              border: `1.5px solid ${COLORS.PRIMARY}40`, borderRadius: '12px',
              fontSize: '14px', fontWeight: 600,
            }}
          >
            📋 Tất cả chuyến
          </Button>
        </Box>
      </Box>
    </Page>
  );
}
