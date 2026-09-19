import { useState, useEffect } from 'react';
import { Box, Button, Input, Page, Sheet, Spinner, Text, useNavigate, useParams, useSnackbar } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import { tripService } from '../../services/tripService';
import { VEHICLES, DRIVERS } from '../../constants/vehicles';
import { COLORS } from '../../constants/color';
import { findVehicle, findDriver, getVehicleDisplay, getDriverDisplay } from '../../utils/vehicleLookup';
import StatusBadge from '../../components/StatusBadge';

const fmt = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
};

const fmtDate = (d) => {
  if (!d) return '—';
  const p = d.split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
};

export default function DispatcherTripDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingRoute, setEditingRoute] = useState(false);
  const [editFrom, setEditFrom] = useState('');
  const [editTo, setEditTo] = useState('');
  const [editNote, setEditNote] = useState('');
  const [savingRoute, setSavingRoute] = useState(false);

  useEffect(() => { loadTrip(); }, [id]);

  const loadTrip = async () => {
    const data = await tripService.getTripById(id);
    setTrip(data);
    setLoading(false);
  };

  const openEditRoute = () => {
    setEditFrom(trip.fromLocation || '');
    setEditTo(trip.toLocation || '');
    setEditNote('');
    setEditingRoute(true);
  };

  const handleSaveRoute = async () => {
    if (!editFrom.trim() || !editTo.trim()) {
      openSnackbar({ text: 'Vui lòng nhập đầy đủ điểm đi và đến', type: 'error', duration: 2000 });
      return;
    }
    setSavingRoute(true);
    const result = await tripService.updateTripRoute(id, {
      fromLocation: editFrom.trim(),
      toLocation: editTo.trim(),
      dispatcherNote: editNote.trim(),
    });
    setSavingRoute(false);
    if (result.success) {
      openSnackbar({
        text: trip.status === 'in_progress'
          ? '✅ Đã cập nhật lộ trình — tài xế sẽ được thông báo'
          : '✅ Đã cập nhật lộ trình',
        type: 'success', duration: 2500,
      });
      setEditingRoute(false);
      loadTrip();
    } else {
      openSnackbar({ text: result.error || 'Lỗi cập nhật', type: 'error', duration: 2000 });
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Hủy chuyến này?')) return;
    const result = await tripService.cancelTrip(id, 'Hủy bởi điều hành');
    if (result.success) {
      openSnackbar({ text: 'Đã hủy chuyến', type: 'success', duration: 2000 });
      loadTrip();
    }
  };

  if (loading) return (
    <Page><Box style={{ textAlign: 'center', padding: '60px 0' }}><Spinner /></Box></Page>
  );

  if (!trip) return (
    <Page>
      <Box style={{ textAlign: 'center', padding: '60px 20px' }}>
        <Text style={{ fontSize: '36px' }}>😕</Text>
        <Text style={{ color: COLORS.TEXT_MUTED, marginTop: '8px' }}>Không tìm thấy chuyến</Text>
        <Button onClick={() => navigate(-1)} style={{ marginTop: '16px', background: COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: '10px' }}>
          Quay lại
        </Button>
      </Box>
    </Page>
  );

  const vehicle = findVehicle(VEHICLES, trip);
  const driver = findDriver(DRIVERS, trip);
  const vDisplay = getVehicleDisplay(vehicle, trip);
  const dDisplay = getDriverDisplay(driver, trip);
  const totalKm = trip.kmStart && trip.kmEnd ? trip.kmEnd - trip.kmStart : null;

  const card = (children, style = {}) => (
    <Box style={{
      background: 'white', borderRadius: '14px', padding: '16px',
      marginBottom: '12px', boxShadow: COLORS.SHADOW_CARD, ...style
    }}>
      {children}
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

      <Box style={{ padding: '14px', paddingBottom: '90px' }}>
        {/* Trip info */}
        {card(
          <>
            <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <Text bold style={{ fontSize: '15px', color: COLORS.TEXT, flex: 1, marginRight: '8px' }}>
                {trip.tripName || 'Chuyến xe'}
              </Text>
              <Text style={{
                fontSize: '10px', fontWeight: 600, padding: '2px 8px', borderRadius: '10px',
                background: trip.tripType === 'fixed' ? COLORS.BG_PURPLE : COLORS.BG_WARNING,
                color: trip.tripType === 'fixed' ? COLORS.PURPLE : COLORS.ORANGE,
                whiteSpace: 'nowrap',
              }}>
                {trip.tripType === 'fixed' ? '📅 Cố định' : '🚗 Theo yêu cầu'}
              </Text>
            </Box>

            {[
              ['⏰ Ngày & Giờ', `${fmtDate(trip.date)} • ${trip.departTime}`],
              ['🚗 Xe', `${vDisplay.name}${vDisplay.plate ? ' • ' + vDisplay.plate : ''}`],
              ['👤 Tài xế', `${dDisplay.name}${dDisplay.phone ? ' • ' + dDisplay.phone : ''}`],
            ].map(([lbl, val]) => (
              <Box key={lbl} style={{ marginBottom: '8px' }}>
                <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED, marginBottom: '2px' }}>{lbl}</Text>
                <Text style={{ fontSize: '14px', color: COLORS.TEXT }}>{val}</Text>
              </Box>
            ))}

            {/* Route */}
            <Box style={{ background: COLORS.BG_LIGHT, borderRadius: '10px', padding: '10px 12px', marginTop: '8px' }}>
              <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box style={{ flex: 1 }}>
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
                {(trip.status === 'scheduled' || trip.status === 'confirmed' || trip.status === 'in_progress') && (
                  <Box
                    onClick={openEditRoute}
                    style={{
                      background: trip.status === 'in_progress' ? COLORS.BG_WARNING : COLORS.BG_PRIMARY,
                      borderRadius: 8, padding: '4px 10px', cursor: 'pointer', flexShrink: 0, marginLeft: 8,
                    }}
                  >
                    <Text style={{ fontSize: 12, color: trip.status === 'in_progress' ? COLORS.WARNING : COLORS.PRIMARY, fontWeight: 600 }}>
                      ✏️ Sửa tuyến
                    </Text>
                  </Box>
                )}
              </Box>
              {trip.dispatcherNote && (
                <Box style={{ background: COLORS.BG_WARNING, borderRadius: 8, padding: '6px 8px', marginTop: 8 }}>
                  <Text style={{ fontSize: 11, color: COLORS.TEXT_MUTED }}>💬 Ghi chú điều hành: {trip.dispatcherNote}</Text>
                </Box>
              )}
            </Box>

            {/* Stops */}
            {trip.stops && trip.stops.length > 2 && (
              <Box style={{ marginTop: '10px' }}>
                <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginBottom: '6px' }}>
                  Điểm dừng ({trip.stops.length})
                </Text>
                {trip.stops.map((s, i) => (
                  <Text key={i} style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY, marginBottom: '2px' }}>
                    {i + 1}. {s.location} {s.landmark ? `(${s.landmark})` : ''}
                  </Text>
                ))}
              </Box>
            )}

            {/* Notes */}
            {trip.notes && (
              <Box style={{ background: COLORS.BG_WARNING, borderRadius: '8px', padding: '8px', marginTop: '10px' }}>
                <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginBottom: '2px' }}>Ghi chú</Text>
                <Text style={{ fontSize: '13px', color: COLORS.TEXT_SECONDARY }}>{trip.notes}</Text>
              </Box>
            )}
          </>
        )}

        {/* Passengers */}
        {trip.passengers && trip.passengers.length > 0 && card(
          <>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '10px' }}>
              👥 Hành khách ({trip.passengers.length})
            </Text>
            {trip.passengers.map((p, i) => (
              <Box key={i} style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '8px 0', borderBottom: i < trip.passengers.length - 1 ? `1px solid ${COLORS.BORDER_LIGHT}` : 'none'
              }}>
                <Box style={{
                  width: '28px', height: '28px', borderRadius: '50%',
                  background: COLORS.BG_PRIMARY, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: '12px', color: COLORS.PRIMARY, fontWeight: 700
                }}>
                  {p.order}
                </Box>
                <Box>
                  <Text bold style={{ fontSize: '13px', color: COLORS.TEXT }}>{p.name}</Text>
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>Đón tại: {p.fromLocation}</Text>
                </Box>
              </Box>
            ))}
          </>
        )}

        {/* KM info */}
        {(trip.kmStart || trip.kmEnd) && card(
          <>
            <Text bold style={{ fontSize: '14px', color: COLORS.PRIMARY, marginBottom: '10px' }}>📊 Thông tin KM</Text>
            <Box style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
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
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>Tổng</Text>
                  <Text bold style={{ fontSize: '18px', color: COLORS.WARNING }}>{totalKm?.toLocaleString('vi-VN')} km</Text>
                </Box>
              )}
            </Box>
            {trip.additionalCost > 0 && (
              <Text style={{ fontSize: '13px', color: COLORS.WARNING }}>
                💰 Chi phí phát sinh: {trip.additionalCost?.toLocaleString('vi-VN')}đ
              </Text>
            )}
            {trip.checkoutNotes && (
              <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginTop: '6px' }}>
                💬 {trip.checkoutNotes}
              </Text>
            )}
          </>
        )}

        {/* KM Photos */}
        {(trip.kmStartPhoto || trip.kmEndPhoto) && card(
          <>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '10px' }}>📷 Ảnh công tơ mét</Text>
            <Box style={{ display: 'flex', gap: '10px' }}>
              {trip.kmStartPhoto && trip.kmStartPhoto !== 'placeholder' && (
                <Box style={{ flex: 1 }}>
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED, marginBottom: '4px' }}>Bắt đầu</Text>
                  <img src={trip.kmStartPhoto} alt="KM đầu" style={{ width: '100%', borderRadius: '8px', objectFit: 'cover', maxHeight: '140px' }} />
                </Box>
              )}
              {trip.kmEndPhoto && trip.kmEndPhoto !== 'placeholder' && (
                <Box style={{ flex: 1 }}>
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED, marginBottom: '4px' }}>Kết thúc</Text>
                  <img src={trip.kmEndPhoto} alt="KM cuối" style={{ width: '100%', borderRadius: '8px', objectFit: 'cover', maxHeight: '140px' }} />
                </Box>
              )}
              {(trip.kmStartPhoto === 'placeholder' || trip.kmEndPhoto === 'placeholder') && (
                <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED }}>📷 Ảnh đã chụp (chế độ test)</Text>
              )}
            </Box>
          </>
        )}

        {/* GPS */}
        {(trip.startGPS || trip.endGPS) && card(
          <>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '8px' }}>📍 Vị trí GPS</Text>
            {trip.startGPS && (
              <Text style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY, marginBottom: '4px' }}>
                Bắt đầu: {trip.startGPS.lat?.toFixed(5)}, {trip.startGPS.lng?.toFixed(5)}
              </Text>
            )}
            {trip.endGPS && (
              <Text style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY }}>
                Kết thúc: {trip.endGPS.lat?.toFixed(5)}, {trip.endGPS.lng?.toFixed(5)}
              </Text>
            )}
          </>
        )}

        {/* Timeline */}
        {card(
          <>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '12px' }}>⏱️ Lịch sử</Text>
            {[
              { time: trip.createdAt, label: 'Tạo chuyến', color: COLORS.PURPLE },
              { time: trip.confirmedAt, label: 'Xác nhận', color: COLORS.PRIMARY },
              { time: trip.checkinTime, label: 'Bắt đầu chạy', color: COLORS.SUCCESS },
              { time: trip.checkoutTime, label: 'Hoàn thành', color: COLORS.TEXT_MUTED },
            ].filter(e => e.time).map((e, i) => (
              <Box key={i} style={{ display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'flex-start' }}>
                <Box style={{
                  width: '24px', height: '24px', borderRadius: '50%', background: e.color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                }}>
                  <Text style={{ color: 'white', fontSize: '11px' }}>✓</Text>
                </Box>
                <Box>
                  <Text style={{ fontSize: '13px', fontWeight: 600, color: COLORS.TEXT }}>{e.label}</Text>
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>{fmt(e.time)}</Text>
                </Box>
              </Box>
            ))}
          </>
        )}
      </Box>

      {/* Edit route bottom sheet */}
      <Sheet
        visible={editingRoute}
        onClose={() => setEditingRoute(false)}
        title="✏️ Sửa lộ trình"
        autoHeight
        swipeToClose
      >
        <Box style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {trip.status === 'in_progress' && (
            <Box style={{ background: COLORS.BG_WARNING, borderRadius: 8, padding: '6px 10px' }}>
              <Text style={{ fontSize: 12, color: COLORS.WARNING }}>
                ⚠️ Chuyến đang chạy — tài xế sẽ nhận thông báo và phải xác nhận đã biết
              </Text>
            </Box>
          )}
          <Input
            label="Điểm đi *"
            value={editFrom}
            onChange={e => setEditFrom(e.target.value)}
            clearable
          />
          <Input
            label="Điểm đến *"
            value={editTo}
            onChange={e => setEditTo(e.target.value)}
            clearable
          />
          <Input
            label="Ghi chú cho tài xế"
            value={editNote}
            onChange={e => setEditNote(e.target.value)}
            placeholder="VD: Đổi điểm đón do khách yêu cầu..."
            clearable
          />
          <Box style={{ display: 'flex', gap: 10 }}>
            <Button
              onClick={() => setEditingRoute(false)}
              style={{ flex: 1, height: 46, background: COLORS.BG_MUTED, color: COLORS.TEXT_MUTED, border: 'none', borderRadius: 12 }}
            >
              Hủy
            </Button>
            <Button
              onClick={handleSaveRoute}
              disabled={savingRoute}
              style={{ flex: 2, height: 46, background: COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: 12, fontWeight: 700 }}
            >
              {savingRoute ? '⏳ Đang lưu...' : '✅ Lưu thay đổi'}
            </Button>
          </Box>
        </Box>
      </Sheet>

      {/* Action buttons — scheduled = confirmed, chỉ có Sửa & Hủy */}
      {(trip.status === 'scheduled' || trip.status === 'confirmed') && (
        <Box style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          padding: '12px 16px', background: 'white',
          boxShadow: COLORS.SHADOW_BOTTOM,
          display: 'flex', gap: '10px'
        }}>
          <Button
            onClick={() => navigate(`/dispatcher/trip/${id}/edit`)}
            style={{ flex: 1, height: '48px', background: COLORS.BG_MUTED, color: COLORS.TEXT_SECONDARY, border: 'none', borderRadius: '12px', fontSize: '15px' }}
          >
            ✏️ Sửa
          </Button>
          <Button
            onClick={handleCancel}
            style={{ flex: 1, height: '48px', background: COLORS.ERROR, color: 'white', border: 'none', borderRadius: '12px', fontSize: '15px' }}
          >
            🚫 Hủy
          </Button>
        </Box>
      )}
    </Page>
  );
}
