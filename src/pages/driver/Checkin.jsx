import { useState, useEffect, useRef } from 'react';
import { Box, Button, Input, Modal, Page, Spinner, Text, useNavigate, useParams, useSnackbar } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import { chooseImage, openChat } from 'zmp-sdk/apis';
import { compressImage, uploadImageToErpNext } from '../../utils/imageUtils';
import { tripService } from '../../services/tripService';
import { authService } from '../../services/authService';
import { VEHICLES } from '../../constants/vehicles';
import { COLORS } from '../../constants/color';

export default function Checkin() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const currentUser = authService.getCurrentUser();
  const dispatcherZaloId = currentUser?.dispatcherZaloId || null;
  const dispatcherName = currentUser?.dispatcherName || 'Điều hành';

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [kmStart, setKmStart] = useState('');
  const [kmAutoFilled, setKmAutoFilled] = useState(false); // flag: KM filled from prev trip
  const [prevKmEnd, setPrevKmEnd] = useState(null);        // previous trip kmEnd for hint
  const [kmPhoto, setKmPhoto] = useState(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [checkinNotes, setCheckinNotes] = useState('');
  const [kmError, setKmError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [notifyModal, setNotifyModal] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const notifyDone = useRef(false);
  const [blockingTrip, setBlockingTrip] = useState(null);

  const handleNotify = async () => {
    if (!notifyModal || notifyDone.current) return;
    notifyDone.current = true;
    try { await openChat({ type: 'user', id: String(notifyModal.targetId), message: notifyModal.message }); } catch (_) {}
    setNotifyModal(null);
    navigate('/driver');
  };

  useEffect(() => {
    if (!notifyModal) { setCountdown(0); notifyDone.current = false; return; }
    setCountdown(6);
    const timer = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { clearInterval(timer); return 0; }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [!!notifyModal]);

  useEffect(() => {
    if (notifyModal && countdown === 0 && !notifyDone.current) handleNotify();
  }, [countdown]);

  useEffect(() => { loadTrip(); }, [id]);

  const loadTrip = async () => {
    const data = await tripService.getTripById(id);
    setTrip(data);

    // Check if there's an in_progress trip for this driver that's NOT this trip
    const allTrips = data?.driverId ? await tripService.getTodayTripsByDriver(data.driverId) : [];
    const activeOther = allTrips.find(t => t.status === 'in_progress' && String(t.id) !== String(id));
    if (activeOther) setBlockingTrip(activeOther);

    // Auto-fill KM from last completed trip of the same vehicle today
    if (data?.vehicleId) {
      const prev = await tripService.getLastCompletedTripByVehicle(data.vehicleId);
      if (prev?.kmEnd) {
        setKmStart(String(prev.kmEnd));
        setKmAutoFilled(true);
        setPrevKmEnd(prev.kmEnd);
      }
    }

    setLoading(false);
  };

  const handleGetPhoto = async () => {
    setPhotoLoading(true);
    try {
      const result = await chooseImage({ sourceType: ['camera', 'album'], count: 1 });
      const path = result?.filePaths?.[0] || result?.tempFilePaths?.[0];
      if (path) {
        const blob = await compressImage(path, { maxWidth: 1280, quality: 0.7 });
        const uploadResult = await uploadImageToErpNext(blob, `checkin_km_${Date.now()}.jpg`);
        setKmPhoto(uploadResult.success ? uploadResult.url : path);
      } else {
        setKmPhoto('captured');
      }
    } catch {
      setKmPhoto('captured');
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleSubmit = async () => {
    const km = parseFloat(kmStart);
    if (!kmStart || isNaN(km) || km < 0) {
      setKmError('Vui lòng nhập số KM hợp lệ');
      return;
    }
    setKmError('');
    setSubmitting(true);
    const result = await tripService.checkinTrip(id, {
      kmStart: km,
      kmStartPhoto: kmPhoto,
      checkinNotes,
    });
    setSubmitting(false);
    if (result.success) {
      openSnackbar({ text: '✅ Đã bắt đầu chuyến!', type: 'success', duration: 2000 });
      if (dispatcherZaloId) {
        const vName = trip.vehicleName || '';
        const vPlate = trip.licensePlate || '';
        const msg = `Bắt đầu chuyến ${trip.departTime || ''} ${trip.fromLocation} → ${trip.toLocation}\nXe: ${vName}${vPlate ? ' ' + vPlate : ''}`;
        setNotifyModal({ recipient: dispatcherName, message: msg, targetId: dispatcherZaloId });
      } else {
        setTimeout(() => navigate('/driver'), 1500);
      }
    } else {
      setSubmitError(result.error || 'Có lỗi xảy ra');
    }
  };

  if (loading) return (
    <Page><Box style={{ textAlign: 'center', padding: 80 }}><Spinner /></Box></Page>
  );
  if (!trip) return (
    <Page><Box style={{ textAlign: 'center', padding: 60 }}>
      <Text style={{ color: COLORS.TEXT_MUTED }}>Không tìm thấy chuyến</Text>
      <Button onClick={() => navigate(-1)} style={{ marginTop: 12 }}>Quay lại</Button>
    </Box></Page>
  );

  if (blockingTrip) {
    return (
      <Page>
        <AppHeader gradient={COLORS.HEADER_GRADIENT} title="⚠️ Chuyến chưa hoàn thành" onBack={() => navigate(-1)} />
        <Box style={{ padding: '20px 16px' }}>
          <Box style={{ background: COLORS.BG_WARNING, borderRadius: 16, padding: 20, textAlign: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 48 }}>⚠️</Text>
            <Text bold style={{ fontSize: 16, color: COLORS.WARNING, marginTop: 12, marginBottom: 8 }}>
              Còn chuyến chưa hoàn thành
            </Text>
            <Text style={{ fontSize: 13, color: COLORS.TEXT_MUTED, lineHeight: 1.5 }}>
              Bạn cần nhập thông tin kết thúc cho chuyến đang chạy trước khi bắt đầu chuyến mới.
            </Text>
          </Box>
          <Box style={{ background: 'white', borderRadius: 14, padding: '14px 16px', boxShadow: COLORS.SHADOW_CARD, marginBottom: 16 }}>
            <Text bold style={{ fontSize: 13, color: COLORS.TEXT, marginBottom: 4 }}>Chuyến đang chạy:</Text>
            <Text style={{ fontSize: 13, color: COLORS.TEXT_MUTED }}>{blockingTrip.tripName || blockingTrip.fromLocation + ' → ' + blockingTrip.toLocation}</Text>
            <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED, marginTop: 4 }}>🕐 Bắt đầu: {blockingTrip.checkinTime ? new Date(blockingTrip.checkinTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—'}</Text>
          </Box>
          <Button
            onClick={() => navigate(`/driver/checkout/${blockingTrip.id}`)}
            style={{ width: '100%', height: 52, background: COLORS.WARNING, color: 'white', border: 'none', borderRadius: 14, fontSize: 16, fontWeight: 700 }}
          >
            🏁 Hoàn thành chuyến đang chạy
          </Button>
        </Box>
      </Page>
    );
  }

  const vehicle = VEHICLES.find(v => v.id === trip.vehicleId);

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        title="🚀 Bắt đầu chuyến"
        onBack={() => navigate(-1)}

      />

      <Box style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 80 }}>
        {/* Trip info */}
        <Box style={{ background: 'white', borderRadius: 14, padding: '12px 14px', boxShadow: COLORS.SHADOW_CARD }}>
          <Text bold style={{ fontSize: 13, color: COLORS.TEXT, marginBottom: 4 }}>{trip.tripName}</Text>
          <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED }}>
            🚗 {vehicle?.name} • {vehicle?.plate} &nbsp;|&nbsp; ⏰ {trip.departTime}
          </Text>
          <Text style={{ fontSize: 12, color: COLORS.TEXT_SECONDARY, marginTop: 4 }}>
            📍 {trip.fromLocation} → {trip.toLocation}
          </Text>
        </Box>

        {/* KM Input */}
        <Box style={{
          background: 'white', borderRadius: 14, padding: '14px',
          boxShadow: COLORS.SHADOW_CARD,
          borderLeft: `4px solid ${kmError ? COLORS.ERROR : COLORS.SUCCESS}`,
        }}>
          <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text bold style={{ fontSize: 14, color: COLORS.TEXT }}>
              Số KM đầu <Text style={{ color: COLORS.ERROR, display: 'inline' }}>*</Text>
            </Text>
            {kmAutoFilled && (
              <Text style={{ fontSize: 11, color: COLORS.SUCCESS, fontWeight: 600 }}>
                ✅ Tự động từ chuyến trước
              </Text>
            )}
          </Box>
          <Input
            type="number"
            inputMode="numeric"
            placeholder="VD: 14500"
            value={kmStart}
            onChange={e => { setKmStart(e.target.value); setKmError(''); setKmAutoFilled(false); }}
            status={kmError ? 'error' : ''}
            errorText={kmError}
          />
          {kmAutoFilled && prevKmEnd && (
            <Box style={{ background: COLORS.BG_SUCCESS, borderRadius: 8, padding: '5px 10px', marginTop: 6 }}>
              <Text style={{ fontSize: 11, color: COLORS.TEXT_SECONDARY }}>
                KM cuối chuyến trước: <strong>{prevKmEnd.toLocaleString('vi-VN')}</strong> — bạn có thể sửa nếu cần
              </Text>
            </Box>
          )}
        </Box>

        {/* Photo — optional */}
        <Box style={{ background: 'white', borderRadius: 14, padding: 14, boxShadow: COLORS.SHADOW_CARD }}>
          <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text bold style={{ fontSize: 14, color: COLORS.TEXT }}>📷 Ảnh công tơ mét</Text>
            <Text style={{ fontSize: 11, color: COLORS.TEXT_MUTED }}>Không bắt buộc</Text>
          </Box>
          {kmPhoto && kmPhoto !== 'captured' ? (
            <img src={kmPhoto} alt="KM" style={{ width: '100%', maxHeight: 140, objectFit: 'cover', borderRadius: 10, marginBottom: 8 }} />
          ) : kmPhoto === 'captured' ? (
            <Box style={{ background: COLORS.BG_SUCCESS, borderRadius: 10, padding: '10px', textAlign: 'center', marginBottom: 8 }}>
              <Text style={{ fontSize: 12, color: COLORS.SUCCESS }}>✅ Đã chụp ảnh</Text>
            </Box>
          ) : null}
          <Button
            onClick={handleGetPhoto} disabled={photoLoading}
            style={{
              width: '100%', height: 42,
              background: kmPhoto ? COLORS.BG_SUCCESS : COLORS.BG_MUTED,
              color: kmPhoto ? COLORS.SUCCESS : COLORS.TEXT_SECONDARY,
              border: `1.5px solid ${kmPhoto ? COLORS.SUCCESS : COLORS.BORDER}`,
              borderRadius: 10, fontSize: 13,
            }}
          >
            {photoLoading ? '⏳ Đang mở...' : kmPhoto ? '🔄 Chụp lại' : '📷 Chụp ảnh công tơ mét'}
          </Button>
        </Box>

        {/* Checkin Notes */}
        <Box style={{ background: 'white', borderRadius: 14, padding: 14, boxShadow: COLORS.SHADOW_CARD }}>
          <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text bold style={{ fontSize: 14, color: COLORS.TEXT }}>💬 Ghi chú bắt đầu</Text>
            <Text style={{ fontSize: 11, color: COLORS.TEXT_MUTED }}>Không bắt buộc</Text>
          </Box>
          <textarea
            placeholder="Tình trạng xe trước chuyến, ghi chú đặc biệt..."
            value={checkinNotes}
            onChange={e => setCheckinNotes(e.target.value)}
            rows={2}
            style={{
              width: '100%', padding: '10px 12px', fontSize: 13,
              border: `1.5px solid ${COLORS.BORDER}`, borderRadius: 10,
              outline: 'none', resize: 'none', boxSizing: 'border-box',
              fontFamily: 'inherit', color: COLORS.TEXT,
            }}
          />
        </Box>

        {submitError && (
          <Box style={{ background: COLORS.BG_ERROR, borderRadius: 10, padding: '10px 14px' }}>
            <Text style={{ fontSize: 13, color: COLORS.ERROR }}>❌ {submitError}</Text>
          </Box>
        )}
      </Box>

      {/* Fixed submit button */}
      <Box style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        padding: '10px 14px', background: 'white',
        boxShadow: COLORS.SHADOW_ELEVATED,
      }}>
        <Button
          onClick={handleSubmit} disabled={submitting}
          style={{
            width: '100%', height: 52,
            background: submitting ? COLORS.BORDER : COLORS.SUCCESS,
            color: 'white', border: 'none', borderRadius: 14,
            fontSize: 17, fontWeight: 700,
          }}
        >
          {submitting ? '⏳ Đang xử lý...' : '🚀 XÁC NHẬN BẮT ĐẦU'}
        </Button>
      </Box>

      {/* Nhắn tin cho điều hành */}
      <Modal
        visible={!!notifyModal}
        title="📩 Nhắn tin cho điều hành"
        onClose={() => {}}
        actions={[
          {
            text: countdown > 0 ? `💬 Nhắn tin ngay (${countdown}s)` : '💬 Đang mở chat...',
            highLight: true,
            close: false,
            onClick: handleNotify,
          },
        ]}
      >
        {notifyModal && (
          <Box style={{ padding: '0 4px' }}>
            <Text style={{ fontSize: 13, color: COLORS.TEXT_SECONDARY, marginBottom: 6 }}>
              Người nhận: <strong>{notifyModal.recipient}</strong>
            </Text>
            <Box style={{ background: COLORS.BG_PAGE, borderRadius: 10, padding: '10px 12px' }}>
              <Text style={{ fontSize: 13, color: COLORS.TEXT, whiteSpace: 'pre-line' }}>
                {notifyModal.message}
              </Text>
            </Box>
          </Box>
        )}
      </Modal>
    </Page>
  );
}
