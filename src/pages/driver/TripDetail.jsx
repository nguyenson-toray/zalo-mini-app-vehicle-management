import { useState, useEffect } from 'react';
import { Box, Button, Page, Spinner, Text, useNavigate, useParams } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import { tripService } from '../../services/tripService';
import { VEHICLES, DRIVERS } from '../../constants/vehicles';
import { findVehicle, findDriver, getVehicleDisplay, getDriverDisplay } from '../../utils/vehicleLookup';
import { TRIP_STATUS_CONFIG } from '../../constants/tripStatus';
import StatusBadge from '../../components/StatusBadge';
import { COLORS } from '../../constants/color';

const fmt = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
};

export default function DriverTripDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ackLoading, setAckLoading] = useState(false);

  useEffect(() => { loadTrip(); }, [id]);

  const loadTrip = async () => {
    const data = await tripService.getTripById(id);
    setTrip(data);
    setLoading(false);
  };

  const handleAcknowledgeRoute = async () => {
    setAckLoading(true);
    await tripService.acknowledgeRouteChange(id);
    setAckLoading(false);
    loadTrip();
  };

  if (loading) return (
    <Page>
      <Box style={{ textAlign: 'center', padding: '80px 0' }}>
        <Spinner />
      </Box>
    </Page>
  );

  if (!trip) return (
    <Page>
      <Box style={{ textAlign: 'center', padding: '60px 16px' }}>
        <Text style={{ color: COLORS.TEXT_MUTED }}>Không tìm thấy chuyến đi</Text>
        <Button onClick={() => navigate(-1)} style={{ marginTop: '16px' }}>Quay lại</Button>
      </Box>
    </Page>
  );

  const vehicle = findVehicle(VEHICLES, trip);
  const driver = findDriver(DRIVERS, trip);
  const vDisplay = getVehicleDisplay(vehicle, trip);
  const dDisplay = getDriverDisplay(driver, trip);
  const totalKm = trip.kmStart && trip.kmEnd ? trip.kmEnd - trip.kmStart : null;
  const cfg = TRIP_STATUS_CONFIG[trip.status] || {};

  const section = (children, style = {}) => (
    <Box style={{
      background: 'white', borderRadius: '14px', padding: '14px 16px',
      marginBottom: '10px', boxShadow: COLORS.SHADOW_CARD, ...style
    }}>
      {children}
    </Box>
  );

  const row = (label, value) => (
    <Box style={{ marginBottom: '10px' }}>
      <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED, marginBottom: '2px' }}>{label}</Text>
      <Text style={{ fontSize: '14px', color: COLORS.TEXT, fontWeight: 500 }}>{value || '—'}</Text>
    </Box>
  );

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        title="Chi tiết chuyến xe"
        onBack={() => navigate(-1)}

        rightContent={<StatusBadge status={trip.status} type="trip" size="sm" />}
      />

      <Box style={{ padding: '12px 14px', paddingBottom: '80px' }}>
        {/* Route changed warning banner */}
        {trip.routeChanged && (
          <Box style={{
            background: COLORS.BG_WARNING, borderRadius: 14, padding: '12px 14px',
            marginBottom: 10, borderLeft: `4px solid ${COLORS.WARNING}`,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
          }}>
            <Box style={{ flex: 1 }}>
              <Text bold style={{ fontSize: 13, color: COLORS.WARNING, marginBottom: 2 }}>⚠️ Lộ trình đã thay đổi!</Text>
              <Text style={{ fontSize: 12, color: COLORS.TEXT_SECONDARY }}>
                {trip.fromLocation} → {trip.toLocation}
              </Text>
              {trip.dispatcherNote && (
                <Text style={{ fontSize: 11, color: COLORS.TEXT_MUTED, marginTop: 2 }}>💬 {trip.dispatcherNote}</Text>
              )}
            </Box>
            <Button
              onClick={handleAcknowledgeRoute}
              disabled={ackLoading}
              style={{
                background: COLORS.WARNING, color: 'white', border: 'none',
                borderRadius: 10, fontSize: 12, padding: '8px 12px', flexShrink: 0,
              }}
            >
              {ackLoading ? '...' : '✅ Đã biết'}
            </Button>
          </Box>
        )}

        {/* Trip info */}
        {section(
          <>
            <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <Text bold style={{ fontSize: '15px', color: COLORS.TEXT }}>{trip.tripName || 'Chuyến xe'}</Text>
              <Text style={{
                fontSize: '10px', fontWeight: 600, padding: '2px 8px', borderRadius: '10px',
                background: trip.tripType === 'fixed' ? COLORS.BG_PURPLE : COLORS.BG_WARNING,
                color: trip.tripType === 'fixed' ? COLORS.PURPLE : COLORS.ORANGE,
              }}>
                {trip.tripType === 'fixed' ? '📅 Cố định' : '🚗 Theo yêu cầu'}
              </Text>
            </Box>
            {row('⏰ Ngày & Giờ', `${trip.date} • ${trip.departTime}`)}
            {row('🚗 Phương tiện', `${vDisplay.name}${vDisplay.plate ? ' • ' + vDisplay.plate : ''}`)}
            {row('👤 Tài xế', dDisplay.name)}

            {/* Route */}
            <Box style={{ background: COLORS.BG_LIGHT, borderRadius: '10px', padding: '10px 12px', marginTop: '4px' }}>
              <Box style={{ display: 'flex', gap: '8px', marginBottom: '6px' }}>
                <Text style={{ color: COLORS.SUCCESS }}>📍</Text>
                <Text style={{ fontSize: '13px', color: COLORS.TEXT }}>{trip.fromLocation || '—'}</Text>
              </Box>
              <Box style={{ borderLeft: `1px dashed ${COLORS.BORDER}`, height: '12px', marginLeft: '9px', marginBottom: '6px' }} />
              <Box style={{ display: 'flex', gap: '8px' }}>
                <Text style={{ color: COLORS.ERROR }}>📍</Text>
                <Text style={{ fontSize: '13px', color: COLORS.TEXT }}>{trip.toLocation || '—'}</Text>
              </Box>
            </Box>

            {/* Stops */}
            {trip.stops && trip.stops.length > 2 && (
              <Box style={{ marginTop: '10px' }}>
                <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginBottom: '6px' }}>Điểm dừng ({trip.stops.length})</Text>
                {trip.stops.map((s, i) => (
                  <Text key={i} style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY, marginBottom: '2px' }}>
                    {i + 1}. {s.location}
                  </Text>
                ))}
              </Box>
            )}

            {/* Passengers */}
            {trip.passengers && trip.passengers.length > 0 && (
              <Box style={{ marginTop: '10px' }}>
                <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginBottom: '6px' }}>
                  Hành khách ({trip.passengers.length})
                </Text>
                {trip.passengers.map((p, i) => (
                  <Text key={i} style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY, marginBottom: '2px' }}>
                    {p.order}. {p.name} – {p.fromLocation}
                  </Text>
                ))}
              </Box>
            )}
          </>
        )}

        {/* KM Summary */}
        {(trip.kmStart || trip.kmEnd) && section(
          <>
            <Text bold style={{ fontSize: '14px', color: COLORS.PRIMARY, marginBottom: '10px' }}>📊 Thông tin KM</Text>
            <Box style={{ display: 'flex', gap: '10px' }}>
              {trip.kmStart && (
                <Box style={{ flex: 1, background: COLORS.BG_PRIMARY, borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>KM đầu</Text>
                  <Text bold style={{ fontSize: '18px', color: COLORS.PRIMARY }}>{trip.kmStart?.toLocaleString('vi-VN')}</Text>
                </Box>
              )}
              {trip.kmEnd && (
                <Box style={{ flex: 1, background: COLORS.BG_SUCCESS, borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>KM cuối</Text>
                  <Text bold style={{ fontSize: '18px', color: COLORS.SUCCESS }}>{trip.kmEnd?.toLocaleString('vi-VN')}</Text>
                </Box>
              )}
              {totalKm !== null && (
                <Box style={{ flex: 1, background: COLORS.BG_WARNING, borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>Tổng KM</Text>
                  <Text bold style={{ fontSize: '18px', color: COLORS.WARNING }}>{totalKm?.toLocaleString('vi-VN')}</Text>
                </Box>
              )}
            </Box>
            {trip.additionalCost > 0 && (
              <Text style={{ fontSize: '12px', color: COLORS.WARNING, marginTop: '8px' }}>
                💰 Chi phí phát sinh: {trip.additionalCost?.toLocaleString('vi-VN')}đ
              </Text>
            )}
            {trip.checkinNotes && (
              <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED, marginTop: '6px' }}>💬 Lúc bắt đầu: {trip.checkinNotes}</Text>
            )}
          </>
        )}

        {/* KM Photos */}
        {(trip.kmStartPhoto || trip.kmEndPhoto) && section(
          <>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '10px' }}>📷 Ảnh công tơ mét</Text>
            <Box style={{ display: 'flex', gap: '10px' }}>
              {trip.kmStartPhoto && (
                <Box style={{ flex: 1 }}>
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED, marginBottom: '4px' }}>Lúc bắt đầu</Text>
                  <img src={trip.kmStartPhoto} alt="KM đầu" style={{ width: '100%', borderRadius: '8px', objectFit: 'cover', maxHeight: '120px' }} />
                </Box>
              )}
              {trip.kmEndPhoto && (
                <Box style={{ flex: 1 }}>
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED, marginBottom: '4px' }}>Lúc kết thúc</Text>
                  <img src={trip.kmEndPhoto} alt="KM cuối" style={{ width: '100%', borderRadius: '8px', objectFit: 'cover', maxHeight: '120px' }} />
                </Box>
              )}
            </Box>
          </>
        )}

        {/* Timeline */}
        {section(
          <>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '12px' }}>⏱️ Lịch sử</Text>
            {[
              { time: trip.createdAt, label: 'Tạo chuyến', color: COLORS.PURPLE },
              { time: trip.confirmedAt, label: 'Xác nhận', color: COLORS.PRIMARY },
              { time: trip.checkinTime, label: 'Bắt đầu', color: COLORS.SUCCESS },
              { time: trip.checkoutTime, label: 'Hoàn thành', color: COLORS.TEXT_MUTED },
            ].filter(e => e.time).map((e, i) => (
              <Box key={i} style={{ display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'flex-start' }}>
                <Box style={{
                  width: '28px', height: '28px', borderRadius: '50%', background: e.color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                }}>
                  <Text style={{ color: 'white', fontSize: '12px' }}>✓</Text>
                </Box>
                <Box>
                  <Text style={{ fontSize: '13px', fontWeight: 600, color: COLORS.TEXT }}>{e.label}</Text>
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>{fmt(e.time)}</Text>
                </Box>
              </Box>
            ))}
          </>
        )}

        {/* GPS */}
        {(trip.startGPS || trip.endGPS) && section(
          <>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '10px' }}>📍 Vị trí GPS</Text>
            <Box style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {trip.startGPS && (
                <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: COLORS.BG_SUCCESS, borderRadius: 8, padding: '8px 12px' }}>
                  <Box>
                    <Text style={{ fontSize: 11, color: COLORS.TEXT_MUTED }}>Điểm bắt đầu</Text>
                    <Text style={{ fontSize: 12, color: COLORS.TEXT }}>{trip.startGPS.lat?.toFixed(5)}, {trip.startGPS.lng?.toFixed(5)}</Text>
                  </Box>
                  <Text
                    onClick={() => window.open(`https://maps.google.com/?q=${trip.startGPS.lat},${trip.startGPS.lng}`, '_blank')}
                    style={{ fontSize: 12, color: COLORS.PRIMARY, textDecoration: 'underline', cursor: 'pointer' }}
                  >
                    Xem bản đồ
                  </Text>
                </Box>
              )}
              {trip.endGPS && (
                <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: COLORS.BG_WARNING, borderRadius: 8, padding: '8px 12px' }}>
                  <Box>
                    <Text style={{ fontSize: 11, color: COLORS.TEXT_MUTED }}>Điểm kết thúc</Text>
                    <Text style={{ fontSize: 12, color: COLORS.TEXT }}>{trip.endGPS.lat?.toFixed(5)}, {trip.endGPS.lng?.toFixed(5)}</Text>
                  </Box>
                  <Text
                    onClick={() => window.open(`https://maps.google.com/?q=${trip.endGPS.lat},${trip.endGPS.lng}`, '_blank')}
                    style={{ fontSize: 12, color: COLORS.PRIMARY, textDecoration: 'underline', cursor: 'pointer' }}
                  >
                    Xem bản đồ
                  </Text>
                </Box>
              )}
            </Box>
          </>
        )}

        {/* Notes */}
        {trip.checkoutNotes && section(
          <>
            <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginBottom: '4px' }}>💬 Ghi chú kết thúc</Text>
            <Text style={{ fontSize: '13px', color: COLORS.TEXT }}>{trip.checkoutNotes}</Text>
          </>
        )}
      </Box>

      {/* Action button */}
      {(trip.status === 'scheduled' || trip.status === 'confirmed') && (
        <Box style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '12px 16px', background: 'white', boxShadow: COLORS.SHADOW_BOTTOM, zIndex: 10 }}>
          <Button
            onClick={() => navigate(`/driver/checkin/${trip.id}`)}
            style={{ width: '100%', height: '50px', background: COLORS.SUCCESS, color: 'white', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: 600 }}
          >
            🚀 Bắt đầu chuyến
          </Button>
        </Box>
      )}
      {trip.status === 'in_progress' && (
        <Box style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '12px 16px', background: 'white', boxShadow: COLORS.SHADOW_BOTTOM, zIndex: 10 }}>
          <Button
            onClick={() => navigate(`/driver/checkout/${trip.id}`)}
            style={{ width: '100%', height: '50px', background: COLORS.WARNING, color: 'white', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: 600 }}
          >
            🏁 Kết thúc chuyến
          </Button>
        </Box>
      )}

    </Page>
  );
}
