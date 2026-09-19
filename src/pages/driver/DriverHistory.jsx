import { useState, useEffect } from 'react';
import { Box, Page, Spinner, Text, useNavigate } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import { tripService } from '../../services/tripService';
import { authService } from '../../services/authService';
import { DRIVERS, VEHICLES } from '../../constants/vehicles';
import { COLORS } from '../../constants/color';

const fmtDate = (d) => {
  if (!d) return '';
  const p = d.split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
};

export default function DriverHistory() {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();
  const driverId = user?.driverId;
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !driverId) { navigate('/'); return; }
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await tripService.getTripsByDriver(driverId);
      // Only completed trips with km > 0
      const completed = data.filter(
        t => t.status === 'completed' && t.kmStart != null && t.kmEnd != null && t.kmEnd > t.kmStart
      );
      // Sort newest first
      completed.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      setTrips(completed);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Group trips by date
  const groupedByDate = trips.reduce((acc, trip) => {
    const date = trip.date || 'unknown';
    if (!acc[date]) acc[date] = [];
    acc[date].push(trip);
    return acc;
  }, {});

  const dates = Object.keys(groupedByDate).sort((a, b) => b.localeCompare(a));

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        title="Lịch sử theo ngày"
        onBack={() => navigate('/driver')}
      />

      <Box style={{ padding: '12px 16px', paddingBottom: '16px' }}>
        {loading ? (
          <Box style={{ textAlign: 'center', padding: '40px 0' }}>
            <Spinner />
          </Box>
        ) : dates.length === 0 ? (
          <Box style={{
            textAlign: 'center', padding: '48px 20px',
            background: 'white', borderRadius: '14px',
            boxShadow: COLORS.SHADOW_CARD,
          }}>
            <Text style={{ fontSize: '48px', marginBottom: '12px' }}>📭</Text>
            <Text bold style={{ color: COLORS.TEXT_SECONDARY, fontSize: '15px', marginBottom: '6px' }}>
              Chưa có chuyến hoàn thành
            </Text>
            <Text style={{ color: COLORS.TEXT_MUTED, fontSize: '13px' }}>
              Lịch sử chuyến xe sẽ hiển thị tại đây
            </Text>
          </Box>
        ) : (
          dates.map(date => {
            const dayTrips = groupedByDate[date];
            const dayKmStart = Math.min(...dayTrips.map(t => t.kmStart));
            const dayKmEnd = Math.max(...dayTrips.map(t => t.kmEnd));
            const dayTotalKm = dayTrips.reduce((sum, t) => sum + (t.kmEnd - t.kmStart), 0);

            return (
              <Box key={date} style={{ marginBottom: '16px' }}>
                {/* Date header with summary */}
                <Box style={{
                  background: COLORS.BG_PRIMARY, borderRadius: '12px',
                  padding: '10px 14px', marginBottom: '8px',
                  border: `1px solid ${COLORS.PRIMARY}30`,
                }}>
                  <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <Text bold style={{ fontSize: '14px', color: COLORS.PRIMARY }}>
                      {fmtDate(date)}
                    </Text>
                    <Text style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY }}>
                      {dayTrips.length} chuyến
                    </Text>
                  </Box>
                  <Box style={{ display: 'flex', gap: '8px' }}>
                    <Box style={{ flex: 1, background: 'white', borderRadius: '8px', padding: '6px 8px', textAlign: 'center' }}>
                      <Text style={{ fontSize: '10px', color: COLORS.TEXT_MUTED }}>KM đầu</Text>
                      <Text bold style={{ fontSize: '14px', color: COLORS.PRIMARY }}>{dayKmStart.toLocaleString('vi-VN')}</Text>
                    </Box>
                    <Box style={{ flex: 1, background: 'white', borderRadius: '8px', padding: '6px 8px', textAlign: 'center' }}>
                      <Text style={{ fontSize: '10px', color: COLORS.TEXT_MUTED }}>KM cuối</Text>
                      <Text bold style={{ fontSize: '14px', color: COLORS.SUCCESS }}>{dayKmEnd.toLocaleString('vi-VN')}</Text>
                    </Box>
                    <Box style={{ flex: 1, background: 'white', borderRadius: '8px', padding: '6px 8px', textAlign: 'center' }}>
                      <Text style={{ fontSize: '10px', color: COLORS.TEXT_MUTED }}>Tổng KM</Text>
                      <Text bold style={{ fontSize: '14px', color: COLORS.WARNING }}>{dayTotalKm.toLocaleString('vi-VN')}</Text>
                    </Box>
                  </Box>
                </Box>

                {/* Trip list for that day */}
                {dayTrips.map(trip => {
                  const vehicle = VEHICLES.find(v =>
                    String(v.id) === String(trip.vehicleId) || v.name === trip.vehicleId
                  );
                  const km = trip.kmEnd - trip.kmStart;

                  return (
                    <Box
                      key={trip.id}
                      onClick={() => navigate(`/driver/trip/${trip.id}`)}
                      style={{
                        background: 'white', borderRadius: '12px',
                        padding: '12px 14px', marginBottom: '6px',
                        boxShadow: COLORS.SHADOW_CARD, cursor: 'pointer',
                        borderLeft: `3px solid ${COLORS.SUCCESS}`,
                      }}
                    >
                      <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <Text bold style={{ fontSize: '13px', color: COLORS.TEXT }}>
                          {trip.tripName || `${trip.fromLocation} → ${trip.toLocation}`}
                        </Text>
                        <Text style={{ fontSize: '12px', color: COLORS.SUCCESS, fontWeight: 600 }}>
                          {km.toLocaleString('vi-VN')} km
                        </Text>
                      </Box>
                      <Box style={{ display: 'flex', gap: '12px' }}>
                        <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>
                          {trip.departTime || ''}
                        </Text>
                        <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>
                          KM: {trip.kmStart?.toLocaleString('vi-VN')} → {trip.kmEnd?.toLocaleString('vi-VN')}
                        </Text>
                      </Box>
                      {trip.additionalCost > 0 && (
                        <Text style={{ fontSize: '11px', color: COLORS.WARNING, marginTop: '2px' }}>
                          Chi phí phát sinh: {trip.additionalCost.toLocaleString('vi-VN')}đ
                        </Text>
                      )}
                    </Box>
                  );
                })}
              </Box>
            );
          })
        )}
      </Box>

    </Page>
  );
}
