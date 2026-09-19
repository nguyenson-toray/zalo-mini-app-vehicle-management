import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'zmp-ui';
import { Page, Box, Text } from 'zmp-ui';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { getTripById } from '../../services/tripService';
import { VEHICLES, DRIVERS } from '../../constants/vehicles';
import { formatDate, formatTime, formatDateTime } from '../../utils/dateUtils';
import { formatKM, formatCurrency, formatPhone, calculateDistance } from '../../utils/formatUtils';
import { COLORS } from '../../constants/color';

const TripDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTrip();
  }, [id]);

  const loadTrip = async () => {
    try {
      const tripData = await getTripById(parseInt(id));
      setTrip(tripData);
    } catch (error) {
      console.error('Error loading trip:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Page>
        <LoadingSpinner text="Đang tải..." />
      </Page>
    );
  }

  if (!trip) {
    return (
      <Page>
        <Box style={{ padding: '16px', textAlign: 'center' }}>
          <Text>Không tìm thấy chuyến đi</Text>
        </Box>
      </Page>
    );
  }

  const vehicle = VEHICLES.find((v) => v.id === trip.vehicleId);
  const driver = DRIVERS.find((d) => d.id === trip.driverId);

  return (
    <Page className="page">

      <Box style={{ padding: '16px' }}>
        {/* Basic Info Card */}
        <Box className="card-container" style={{ marginBottom: '16px' }}>
          <Box
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px',
            }}
          >
            <Text size="large" bold>
              🚗 {vehicle?.name}
            </Text>
            <StatusBadge status={trip.status} />
          </Box>

          <Box style={{ marginBottom: '12px' }}>
            <Text size="small" style={{ color: COLORS.TEXT_MUTED, marginBottom: '4px' }}>
              ⏰ Thời gian
            </Text>
            <Text bold>
              {formatDate(trip.date)} - {trip.time}
            </Text>
          </Box>

          <Box style={{ marginBottom: '12px' }}>
            <Text size="small" style={{ color: COLORS.TEXT_MUTED, marginBottom: '4px' }}>
              📍 Địa điểm
            </Text>
            <Box
              style={{
                backgroundColor: COLORS.BG_MUTED,
                padding: '12px',
                borderRadius: '8px',
              }}
            >
              <Box style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                <Text style={{ color: COLORS.SUCCESS }}>🟢</Text>
                <Text>{trip.from}</Text>
              </Box>
              <Box
                style={{
                  borderLeft: `2px dashed ${COLORS.BORDER}`,
                  height: '16px',
                  marginLeft: '8px',
                  marginBottom: '8px',
                }}
              />
              <Box style={{ display: 'flex', gap: '8px' }}>
                <Text style={{ color: COLORS.ERROR }}>🔴</Text>
                <Text>{trip.to}</Text>
              </Box>
            </Box>
          </Box>

          <Box style={{ marginBottom: '12px' }}>
            <Text size="small" style={{ color: COLORS.TEXT_MUTED, marginBottom: '4px' }}>
              👤 Tài xế
            </Text>
            <Text bold>{driver?.name}</Text>
            <Text size="small" style={{ color: COLORS.TEXT_MUTED }}>
              {formatPhone(driver?.phone)}
            </Text>
          </Box>

          {trip.notes && (
            <Box
              style={{
                backgroundColor: COLORS.BG_WARNING,
                padding: '12px',
                borderRadius: '8px',
                marginTop: '12px',
              }}
            >
              <Text size="small" style={{ color: COLORS.TEXT_MUTED, marginBottom: '4px' }}>
                💬 Ghi chú
              </Text>
              <Text>{trip.notes}</Text>
            </Box>
          )}
        </Box>

        {/* Timeline Card */}
        <Box className="card-container" style={{ marginBottom: '16px' }}>
          <Text size="large" bold style={{ marginBottom: '16px' }}>
            ⏱️ Lịch sử thao tác
          </Text>

          <Box style={{ position: 'relative', paddingLeft: '32px' }}>
            {/* Created */}
            <Box
              style={{
                position: 'absolute',
                left: '0',
                width: '24px',
                height: '24px',
                backgroundColor: COLORS.PRIMARY,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: 'white', fontSize: '12px' }}>✓</Text>
            </Box>
            <Box style={{ marginBottom: '24px' }}>
              <Text bold>Tạo yêu cầu</Text>
              <Text size="xSmall" style={{ color: COLORS.TEXT_MUTED }}>
                {formatDateTime(trip.createdAt)}
              </Text>
            </Box>

            {/* Check-in */}
            {trip.checkinTime && (
              <>
                <Box
                  style={{
                    position: 'absolute',
                    left: '11px',
                    width: '2px',
                    height: '24px',
                    backgroundColor: COLORS.BORDER,
                    marginTop: '-24px',
                  }}
                />
                <Box
                  style={{
                    position: 'absolute',
                    left: '0',
                    width: '24px',
                    height: '24px',
                    backgroundColor: COLORS.SUCCESS,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: 'white', fontSize: '12px' }}>✓</Text>
                </Box>
                <Box style={{ marginBottom: '24px' }}>
                  <Text bold>Check-in</Text>
                  <Text size="xSmall" style={{ color: COLORS.TEXT_MUTED }}>
                    {formatDateTime(trip.checkinTime)}
                  </Text>
                  <Text size="xSmall" style={{ color: COLORS.PRIMARY, marginTop: '4px' }}>
                    KM bắt đầu: {formatKM(trip.kmStart)}
                  </Text>
                </Box>
              </>
            )}

            {/* Check-out */}
            {trip.checkoutTime && (
              <>
                <Box
                  style={{
                    position: 'absolute',
                    left: '11px',
                    width: '2px',
                    height: '24px',
                    backgroundColor: COLORS.BORDER,
                    marginTop: '-24px',
                  }}
                />
                <Box
                  style={{
                    position: 'absolute',
                    left: '0',
                    width: '24px',
                    height: '24px',
                    backgroundColor: COLORS.TEXT_MUTED,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: 'white', fontSize: '12px' }}>🏁</Text>
                </Box>
                <Box>
                  <Text bold>Check-out</Text>
                  <Text size="xSmall" style={{ color: COLORS.TEXT_MUTED }}>
                    {formatDateTime(trip.checkoutTime)}
                  </Text>
                  <Text size="xSmall" style={{ color: COLORS.PRIMARY, marginTop: '4px' }}>
                    KM kết thúc: {formatKM(trip.kmEnd)}
                  </Text>
                  {trip.additionalCost > 0 && (
                    <Text size="xSmall" style={{ color: COLORS.WARNING }}>
                      Chi phí khác: {formatCurrency(trip.additionalCost)}
                    </Text>
                  )}
                  {trip.location && (
                    <Text size="xSmall" style={{ color: COLORS.SUCCESS, marginTop: '4px' }}>
                      📍 Vị trí: {trip.location.latitude.toFixed(6)}, {trip.location.longitude.toFixed(6)}
                    </Text>
                  )}
                  {trip.checkoutNotes && (
                    <Text size="xSmall" style={{ color: COLORS.TEXT_MUTED, marginTop: '4px' }}>
                      Ghi chú: {trip.checkoutNotes}
                    </Text>
                  )}
                </Box>
              </>
            )}
          </Box>
        </Box>

        {/* Summary Card */}
        {trip.kmStart && trip.kmEnd && (
          <Box
            className="card-container"
            style={{ backgroundColor: COLORS.BG_PRIMARY, borderLeft: `4px solid ${COLORS.PRIMARY}` }}
          >
            <Text size="large" bold style={{ marginBottom: '12px', color: COLORS.PRIMARY }}>
              📊 Tổng kết
            </Text>
            <Box style={{ marginBottom: '12px' }}>
              <Text size="small" style={{ color: COLORS.TEXT_MUTED }}>
                Quãng đường
              </Text>
              <Text bold style={{ fontSize: '24px', color: COLORS.PRIMARY }}>
                {formatKM(calculateDistance(trip.kmStart, trip.kmEnd))}
              </Text>
            </Box>
            {trip.additionalCost > 0 && (
              <Box>
                <Text size="small" style={{ color: COLORS.TEXT_MUTED }}>
                  Chi phí khác
                </Text>
                <Text bold style={{ fontSize: '20px', color: COLORS.WARNING }}>
                  {formatCurrency(trip.additionalCost)}
                </Text>
              </Box>
            )}
          </Box>
        )}

        {/* Images Card */}
        {trip.images && trip.images.length > 0 && (
          <Box className="card-container">
            <Text size="large" bold style={{ marginBottom: '12px' }}>
              📷 Hình ảnh ({trip.images.length})
            </Text>
            <Box
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
              }}
            >
              {trip.images.map((img, index) => (
                <Box
                  key={index}
                  style={{
                    paddingTop: '100%',
                    position: 'relative',
                    backgroundColor: COLORS.BG_MUTED,
                    borderRadius: '8px',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={img}
                    alt={`Image ${index + 1}`}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                </Box>
              ))}
            </Box>
          </Box>
        )}
      </Box>
    </Page>
  );
};

export default TripDetail;
