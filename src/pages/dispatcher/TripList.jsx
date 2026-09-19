import { useState, useEffect } from 'react';
import { Box, Page, Select, Spinner, Text, useNavigate } from 'zmp-ui';
import { tripService } from '../../services/tripService';
import { VEHICLES, DRIVERS } from '../../constants/vehicles';
import { COLORS } from '../../constants/color';
import TripCard from '../../components/TripCard';
import AppHeader from '../../components/AppHeader';

const { Option } = Select;

export default function TripList() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => { loadTrips(); }, []);

  const loadTrips = async () => {
    setLoading(true);
    const data = await tripService.getTodayTrips();
    setTrips(data.sort((a, b) => (a.departTime || '').localeCompare(b.departTime || '')));
    setLoading(false);
  };

  const handleAction = async (action, trip) => {
    if (action === 'confirm') { await tripService.confirmTrip(trip.id); loadTrips(); }
    else if (action === 'cancel') { await tripService.cancelTrip(trip.id, 'Hủy bởi điều hành'); loadTrips(); }
  };

  const filtered = filter === 'all' ? trips : trips.filter(t => t.status === filter);

  return (
    <Page>
      <AppHeader gradient={COLORS.HEADER_GRADIENT} title="Chuyến hôm nay" onBack={() => navigate(-1)} />

      <Box style={{ padding: '12px 16px' }}>
        <Select value={filter} onChange={(val) => setFilter(val)} style={{ width: '100%' }}>
          <Option value="all" title={`Tất cả (${trips.length})`} />
          <Option value="scheduled" title={`Lên lịch (${trips.filter(t => t.status === 'scheduled').length})`} />
          <Option value="confirmed" title={`Xác nhận (${trips.filter(t => t.status === 'confirmed').length})`} />
          <Option value="in_progress" title={`Đang chạy (${trips.filter(t => t.status === 'in_progress').length})`} />
          <Option value="completed" title={`Hoàn thành (${trips.filter(t => t.status === 'completed').length})`} />
        </Select>
      </Box>

      <Box style={{ padding: '0 16px 16px' }}>
        {loading ? (
          <Box style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}><Spinner /></Box>
        ) : filtered.length === 0 ? (
          <Box style={{ textAlign: 'center', padding: '48px 0' }}>
            <Text style={{ color: COLORS.TEXT_SECONDARY, fontSize: '14px' }}>Không có chuyến nào</Text>
          </Box>
        ) : (
          filtered.map(trip => (
            <TripCard key={trip.id} trip={trip} vehicles={VEHICLES} drivers={DRIVERS} role="dispatcher" onAction={handleAction} />
          ))
        )}
      </Box>

    </Page>
  );
}
