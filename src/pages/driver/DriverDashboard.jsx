import { useState, useEffect } from 'react';
import { Box, Input, Page, Tabs, Text, useNavigate, useSnackbar } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import ReportsTab from '../../components/ReportsTab';
import { SkeletonList } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import PullToRefresh from '../../components/PullToRefresh';
import { tripService } from '../../services/tripService';
import { authService } from '../../services/authService';
import { VEHICLES } from '../../constants/vehicles';
import TripCard from '../../components/TripCard';
import { COLORS } from '../../constants/color';
import RegisterButton from '../../components/RegisterButton';
import LegalLinks from '../../components/LegalLinks';
import useZaloId from '../../hooks/useZaloId';

const { Tab } = Tabs;

export default function DriverDashboard() {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const user = authService.getCurrentUser();
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const driverId = user?.driverId; // = Zalo user ID
  const isToday = selectedDate === todayStr;
  const isLeader = !!user?.isLeader;
  const zaloUserId = useZaloId();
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
          tripService.getAvailableFixedTemplatesForDriver(driverId, user?.vehicleId),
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
    }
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

  const tripListContent = (
    <PullToRefresh onRefresh={loadData}>
    <Box style={{ padding: '12px 16px' }}>
      <LegalLinks />
      <RegisterButton onDone={loadData} />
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
      </Box>

      {loading ? (
        <SkeletonList count={3} />
      ) : trips.length === 0 ? (
        <EmptyState type="noTrips" subtitle="Chuyến xe sẽ hiển thị tại đây khi điều hành phân công" />
      ) : (
        <Box style={{ paddingBottom: '8px' }}>
          {trips.map(trip => (
            <TripCard
              key={trip.id}
              trip={trip}
              vehicles={VEHICLES}
              drivers={[]}
              role="driver"
              showActions={true}
              hasActiveTrip={inProgressCount > 0}
            />
          ))}
        </Box>
      )}
    </Box>
    </PullToRefresh>
  );

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        subtitle="QUẢN LÝ XE - TIQN"
        userName={user?.name}
        roleLabel={isLeader ? 'Tài xế trưởng' : 'Tài xế'}
        userId={zaloUserId}
        userPhone={user?.phone}
        userAvatar={user?.avatarUrl || user?.avatar}
        userZaloAvatar={user?.zaloAvatar}
        userInitials={user?.initials}
        userEmployee={user?.employee}
        onCopyId={() => openSnackbar({ text: 'Đã copy ID!', type: 'success', duration: 1500 })}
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

      {isLeader ? (
        <Tabs id="driver-tabs" scrollable>
          <Tab key="trips" label="Chuyến xe">
            {tripListContent}
          </Tab>
          <Tab key="reports" label="Báo cáo">
            <ReportsTab />
          </Tab>
        </Tabs>
      ) : (
        tripListContent
      )}

    </Page>
  );
}
