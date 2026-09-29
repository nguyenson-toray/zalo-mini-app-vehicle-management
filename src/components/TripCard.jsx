import { Box, Text, Button } from 'zmp-ui';
import { useNavigate } from 'zmp-ui';
import { COLORS } from '../constants/color';
import StatusBadge from './StatusBadge';
import ChatButton from './ChatButton';

const TripCard = ({
  trip,
  vehicles = [],
  drivers = [],
  onAction,
  showActions = true,
  role = 'driver',
  hasActiveTrip = false,
}) => {
  const navigate = useNavigate();
  // Hỗ trợ cả integer id (local) và string docname (ERPNext)
  const vehicle = vehicles.find(v =>
    String(v.id) === String(trip.vehicleId) || v.name === trip.vehicleId
  );
  const driver = drivers.find(d =>
    String(d.id) === String(trip.driverId) || d.name === trip.driverId
  );

  const handleCardClick = () => {
    if (role === 'driver') navigate(`/driver/trip/${trip.id}`);
    else if (role === 'dispatcher') navigate(`/dispatcher/trip/${trip.id}`);
    else if (role === 'requester') navigate(`/requester/request/${trip.id}`);
  };

  const renderActions = () => {
    if (!showActions) return null;

    if (role === 'dispatcher') {
      if (trip.status === 'cancelled') {
        return (
          <Box style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
            <Button
              size="small"
              onClick={(e) => { e.stopPropagation(); onAction && onAction('recreate', trip); }}
              style={{ background: COLORS.PRIMARY, color: COLORS.TEXT_WHITE, border: 'none', borderRadius: '6px', fontSize: 12, padding: '4px 12px', height: 30 }}
            >
              🔄 Tạo lại
            </Button>
          </Box>
        );
      }
      return null;
    }

    if (role === 'driver') {
      if (trip.status === 'scheduled' || trip.status === 'confirmed') {
        if (hasActiveTrip) {
          return (
            <Box style={{ marginTop: '10px', background: COLORS.BG_ORANGE, borderRadius: '8px', padding: '10px 12px' }}>
              <Text style={{ fontSize: '12px', color: COLORS.WARNING, fontWeight: 600 }}>
                ⚠️ Vui lòng hoàn thành chuyến đang chạy trước
              </Text>
            </Box>
          );
        }
        return (
          <Box style={{ marginTop: '10px' }}>
            <Button
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/driver/checkin/${trip.id}`);
              }}
              style={{ background: COLORS.SUCCESS, color: COLORS.TEXT_WHITE, border: 'none', borderRadius: '8px', width: '100%' }}
            >
              🚀 Bắt đầu chuyến
            </Button>
          </Box>
        );
      }
      if (trip.status === 'in_progress') {
        return (
          <Box style={{ marginTop: '10px' }}>
            <Button
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/driver/checkout/${trip.id}`);
              }}
              style={{ background: COLORS.WARNING, color: COLORS.TEXT_WHITE, border: 'none', borderRadius: '8px', width: '100%' }}
            >
              🏁 Kết thúc chuyến
            </Button>
          </Box>
        );
      }
    }
    return null;
  };

  const tripTypeBadge = trip.tripType === 'fixed'
    ? { label: 'Cố định', color: COLORS.PURPLE, bg: COLORS.BG_PURPLE }
    : { label: 'Theo yêu cầu', color: COLORS.ORANGE, bg: COLORS.BG_ORANGE };

  return (
    <Box
      onClick={handleCardClick}
      style={{
        background: COLORS.BG_WHITE,
        borderRadius: '14px',
        padding: '14px 16px',
        marginBottom: '10px',
        boxShadow: COLORS.SHADOW_ELEVATED,
        cursor: 'pointer',
        borderLeft: `4px solid ${trip.status === 'in_progress' ? COLORS.SUCCESS :
          (trip.status === 'scheduled' || trip.status === 'confirmed') ? COLORS.PRIMARY :
            trip.status === 'completed' ? COLORS.DISABLED :
              trip.status === 'cancelled' ? COLORS.ERROR : COLORS.WARNING
          }`,
      }}
    >
      {/* Top row */}
      <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <Box style={{ flex: 1 }}>
          <Box style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT }}>
              ⏰ {trip.departTime}
            </Text>
            <Text style={{
              background: tripTypeBadge.bg,
              color: tripTypeBadge.color,
              fontSize: '10px',
              fontWeight: 600,
              padding: '1px 6px',
              borderRadius: '10px',
            }}>
              {tripTypeBadge.label}
            </Text>
          </Box>
          <Text style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY }}>
            🚗 {vehicle?.vehicleName || vehicle?.name || trip.vehicleName || 'Xe ?'}
            {(vehicle?.licensePlate || vehicle?.plate || trip.licensePlate) && ` • ${vehicle?.licensePlate || vehicle?.plate || trip.licensePlate}`}
            {' • 👤 '}{driver?.driverName || driver?.driver_name || driver?.name || trip.driverName || 'Tài xế ?'}
          </Text>
        </Box>
        <Box style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <StatusBadge status={trip.status} type="trip" size="sm" />
          {role === 'dispatcher' && trip.driverZaloIdByOa && (
            <ChatButton
              targetUserId={trip.driverZaloIdByOa}
              variant="button"
              message={`Đã xếp chuyến ${trip.departTime || ''} | ${trip.fromLocation || ''} → ${trip.toLocation || ''}`}
            />
          )}
        </Box>
      </Box>

      {/* Route */}
      <Box style={{ background: COLORS.BG_LIGHT, borderRadius: '8px', padding: '8px 10px', marginBottom: '8px' }}>
        <Box style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
          <Text style={{ color: COLORS.SUCCESS, fontSize: '12px' }}>📍</Text>
          <Text style={{ fontSize: '13px', color: COLORS.TEXT, flex: 1 }}>{trip.fromLocation || '—'}</Text>
        </Box>
        <Box style={{ paddingLeft: '6px', borderLeft: `1px dashed ${COLORS.BORDER}`, marginLeft: '6px', marginBottom: '4px', height: '8px' }} />
        <Box style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Text style={{ color: COLORS.ERROR, fontSize: '12px' }}>📍</Text>
          <Text style={{ fontSize: '13px', color: COLORS.TEXT, flex: 1 }}>{trip.toLocation || '—'}</Text>
        </Box>
      </Box>

      {/* Dispatcher note */}
      {trip.dispatcherNote && (
        <Box style={{ background: COLORS.BG_WARNING, borderRadius: '6px', padding: '4px 8px', marginBottom: '4px' }}>
          <Text style={{ fontSize: '12px', color: COLORS.WARNING, fontWeight: 600 }}>
            📌 {trip.dispatcherNote.length > 80 ? trip.dispatcherNote.slice(0, 80) + '...' : trip.dispatcherNote}
          </Text>
        </Box>
      )}

      {/* Purpose */}
      {trip.purpose && (
        <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginBottom: trip.passengers?.length > 0 ? '4px' : 0 }}>
          📝 {trip.purpose.length > 60 ? trip.purpose.slice(0, 60) + '...' : trip.purpose}
        </Text>
      )}

      {/* Passengers / requester names */}
      {trip.passengers && trip.passengers.length > 0 && (
        <Box style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Text style={{ fontSize: '12px', color: COLORS.PRIMARY, flex: 1 }}>
            👤 {trip.passengers.map(p => p.passengerName || p.passenger_name).filter(Boolean).join(', ') || `${trip.passengers.length} HK`}
          </Text>
        </Box>
      )}

      {/* KM info if completed */}
      {trip.status === 'completed' && trip.kmStart != null && trip.kmEnd != null && (
        <Box style={{
          marginTop: '8px', background: COLORS.BG_SUCCESS, borderRadius: '6px',
          padding: '5px 8px', display: 'flex', gap: '12px'
        }}>
          <Text style={{ fontSize: '11px', color: COLORS.SUCCESS }}>
            🛣️ {(parseFloat(trip.kmEnd) - parseFloat(trip.kmStart)).toLocaleString('vi-VN')} km
          </Text>
          {trip.additionalCost > 0 && (
            <Text style={{ fontSize: '11px', color: COLORS.WARNING }}>
              💰 {trip.additionalCost.toLocaleString('vi-VN')}đ
            </Text>
          )}
        </Box>
      )}

      {renderActions()}
    </Box>
  );
};

export default TripCard;
