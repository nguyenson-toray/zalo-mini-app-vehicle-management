import { useState, useEffect } from 'react';
import { Box, Button, Input, Page, Spinner, Text, useNavigate } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import NotificationBell from '../../components/NotificationBell';
import { tripService } from '../../services/tripService';
import { authService } from '../../services/authService';
import { DRIVERS, VEHICLES } from '../../constants/vehicles';
import TripCard from '../../components/TripCard';
import { COLORS } from '../../constants/color';

export default function DriverDashboard() {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const driverId = user?.driverId;
  const localDriver = DRIVERS.find(d => d.name === user?.name) || DRIVERS.find(d => String(d.id) === String(driverId));
  const localDriverId = localDriver?.id;
  const driver = localDriver;
  const isToday = selectedDate === todayStr;

  useEffect(() => {
    if (!user || !driverId) { navigate('/'); return; }
    loadData();
  }, [selectedDate]);

  const loadData = async () => {
    try {
      let tripsData;
      if (isToday) {
        const [todayTrips] = await Promise.all([
          tripService.getTodayTripsByDriver(driverId),
          tripService.getAvailableFixedTemplatesForDriver(driverId, localDriverId),
        ]);
        tripsData = todayTrips;
      } else {
        const allTrips = await tripService.getTripsByDriver(driverId);
        tripsData = allTrips.filter(t => (t.date || t.tripDate) === selectedDate);
      }
      const active = tripsData
        .filter(t => t.status !== 'cancelled')
        .sort((a, b) => (a.departTime || '').localeCompare(b.departTime || ''));
      setTrips(active);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
    setLoading(true);
  };

  const inProgressCount = trips.filter(t => t.status === 'in_progress').length;
  const completedCount = trips.filter(t => t.status === 'completed').length;
  const pendingCount = trips.filter(t => t.status === 'scheduled' || t.status === 'confirmed').length;

  const totalKmToday = trips
    .filter(t => t.status === 'completed' && t.kmStart && t.kmEnd)
    .reduce((sum, t) => sum + (t.kmEnd - t.kmStart), 0);
  const allDone = pendingCount === 0 && inProgressCount === 0 && completedCount > 0;

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        subtitle="QUẢN LÝ XE - TIQN"
        userName={driver?.name || user?.name}
        roleLabel="Tài xế"
        rightContent={<NotificationBell role="driver" userId={user?.employeeId} />}
        inlineChildren={false}
      >
        <Box style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
          {[
            { label: 'Chờ chạy', value: pendingCount, color: 'rgba(17, 0, 255, 0.9)' },
            { label: 'Đang chạy', value: inProgressCount, color: 'rgba(255, 196, 0, 0.97)' },
            { label: 'Hoàn thành', value: completedCount, color: 'rgba(10, 252, 70, 0.9)' },
          ].map(s => (
            <Box key={s.label} style={{
              flex: 1, background: 'rgba(59, 50, 182, 0.2)', borderRadius: '10px',
              padding: '8px', textAlign: 'center',
            }}>
              <Text bold style={{ color: s.color, fontSize: '30px' }}>{s.value}</Text>
              <Text style={{ color: 'rgba(255, 255, 255, 1)', fontSize: '13px' }}>{s.label}</Text>
            </Box>
          ))}
        </Box>
      </AppHeader>

      <Box style={{ padding: '12px 16px' }}>
        {/* All done banner */}
        {allDone && totalKmToday > 0 && (
          <Box style={{
            background: COLORS.HEADER_GRADIENT,
            borderRadius: '14px', padding: '12px 16px', marginBottom: '12px',
            display: 'flex', alignItems: 'center', gap: '12px',
            boxShadow: '0 2px 10px rgba(0,200,83,0.3)',
          }}>
            <Text style={{ fontSize: 32 }}>🏁</Text>
            <Box>
              <Text bold style={{ color: 'white', fontSize: '14px' }}>Hoàn thành tất cả chuyến hôm nay!</Text>
              <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: '13px' }}>
                Tổng quãng đường: <strong>{totalKmToday.toLocaleString('vi-VN')} km</strong>
              </Text>
            </Box>
          </Box>
        )}

        {/* Date picker */}
        <Box style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Input
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
            style={{ flex: 1 }}
          />
          {!isToday && (
            <Box
              onClick={() => { setSelectedDate(todayStr); setLoading(true); }}
              style={{
                background: COLORS.BG_PRIMARY, borderRadius: 8,
                padding: '8px 12px', cursor: 'pointer', whiteSpace: 'nowrap',
              }}
            >
              <Text style={{ fontSize: 12, color: COLORS.PRIMARY, fontWeight: 600 }}>Hôm nay</Text>
            </Box>
          )}
        </Box>

        {/* Section header */}
        <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <Text bold style={{ fontSize: '16px', color: COLORS.TEXT }}>
            📅 {isToday ? 'Chuyến hôm nay' : `Chuyến ngày ${selectedDate.split('-').reverse().join('/')}`}
          </Text>
          <Button
            size="small"
            onClick={handleRefresh}
            disabled={refreshing}
            style={{ background: COLORS.BG_PAGE, color: COLORS.TEXT_SECONDARY, border: 'none', borderRadius: '8px', fontSize: '12px' }}
          >
            {refreshing ? '...' : '🔄 Làm mới'}
          </Button>
        </Box>

        {loading ? (
          <Box style={{ textAlign: 'center', padding: '40px 0' }}>
            <Spinner />
          </Box>
        ) : trips.length === 0 ? (
          <Box style={{
            textAlign: 'center', padding: '48px 20px',
            background: 'white', borderRadius: '14px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          }}>
            <Text style={{ fontSize: '48px', marginBottom: '12px' }}>📭</Text>
            <Text bold style={{ color: COLORS.TEXT_SECONDARY, fontSize: '15px', marginBottom: '6px' }}>
              Không có chuyến nào hôm nay
            </Text>
            <Text style={{ color: COLORS.TEXT_SECONDARY, fontSize: '13px' }}>
              Chuyến xe sẽ hiển thị tại đây khi điều hành phân công
            </Text>
          </Box>
        ) : (
          <Box style={{ paddingBottom: '8px' }}>
            {trips.map(trip => (
              <TripCard
                key={trip.id}
                trip={trip}
                vehicles={VEHICLES}
                drivers={DRIVERS}
                role="driver"
                showActions={true}
                hasActiveTrip={inProgressCount > 0}
              />
            ))}
          </Box>
        )}
      </Box>
    </Page>
  );
}
