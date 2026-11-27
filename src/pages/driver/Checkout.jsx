import { useState, useEffect, useRef } from 'react';
import { Box, Button, Input, Modal, Page, Spinner, Text, useNavigate, useParams, useSnackbar } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import { chooseImage, openChat } from 'zmp-sdk/apis';
import { compressImage, uploadImageToErpNext } from '../../utils/imageUtils';
import { tripService } from '../../services/tripService';
import { authService } from '../../services/authService';
import { VEHICLES } from '../../constants/vehicles';
import { COLORS } from '../../constants/color';

export default function Checkout() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const currentUser = authService.getCurrentUser();
  const dispatcherZaloId = currentUser?.dispatcherZaloId || null;
  const dispatcherName = currentUser?.dispatcherName || 'Điều hành';

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [kmEnd, setKmEnd] = useState('');
  const [kmPhoto, setKmPhoto] = useState(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [additionalCost, setAdditionalCost] = useState('');
  const [notes, setNotes] = useState('');
  const [kmError, setKmError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [notifyModal, setNotifyModal] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const notifyDone = useRef(false);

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
    setLoading(false);
  };

  const handleGetPhoto = async () => {
    setPhotoLoading(true);
    try {
      const result = await chooseImage({ sourceType: ['camera', 'album'], count: 1 });
      const path = result?.filePaths?.[0] || result?.tempFilePaths?.[0];
      if (path) {
        const blob = await compressImage(path, { maxWidth: 1280, quality: 0.7 });
        const uploadResult = await uploadImageToErpNext(blob, `checkout_km_${Date.now()}.jpg`);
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

  const kmEndNum = parseFloat(kmEnd);
  const totalKm = trip?.kmStart && kmEnd && !isNaN(kmEndNum) ? kmEndNum - trip.kmStart : null;

  const handleSubmit = async () => {
    if (!kmEnd || isNaN(kmEndNum) || kmEndNum < 0) {
      setKmError('Vui lòng nhập số KM hợp lệ');
      return;
    }
    if (trip?.kmStart && kmEndNum <= trip.kmStart) {
      setKmError(`KM cuối phải lớn hơn KM đầu (${trip.kmStart.toLocaleString('vi-VN')})`);
      return;
    }
    setKmError('');
    setSubmitting(true);
    const result = await tripService.checkoutTrip(id, {
      kmEnd: kmEndNum,
      kmEndPhoto: kmPhoto,
      notes,
      additionalCost: additionalCost ? parseFloat(additionalCost) : null,
    });
    setSubmitting(false);
    if (result.success) {
      openSnackbar({ text: '🏁 Hoàn thành chuyến!', type: 'success', duration: 2000 });
      if (dispatcherZaloId) {
        const vName = trip.vehicleName || '';
        const vPlate = trip.licensePlate || '';
        const totalKmMsg = trip.kmStart ? `, tổng ${(kmEndNum - trip.kmStart).toLocaleString('vi-VN')} km` : '';
        const msg = `Hoàn thành chuyến ${trip.fromLocation} → ${trip.toLocation}\nXe: ${vName}${vPlate ? ' ' + vPlate : ''}${totalKmMsg}`;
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

  const vehicle = VEHICLES.find(v => v.id === trip.vehicleId);

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        title="🏁 Kết thúc chuyến"
        onBack={() => navigate(-1)}

      />

      <Box style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 80 }}>
        {/* Trip info — compact */}
        <Box style={{ background: 'white', borderRadius: 14, padding: '12px 14px', boxShadow: COLORS.SHADOW_CARD }}>
          <Text bold style={{ fontSize: 13, color: COLORS.TEXT, marginBottom: 4 }}>{trip.tripName}</Text>
          <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED }}>
              🚗 {vehicle?.name} • {vehicle?.plate}
            </Text>
            {/* KM start reminder */}
            <Box style={{ background: COLORS.BG_PRIMARY, borderRadius: 8, padding: '4px 10px' }}>
              <Text bold style={{ fontSize: 14, color: COLORS.PRIMARY }}>KM đầu: {trip.kmStart?.toLocaleString('vi-VN')}</Text>
            </Box>
          </Box>
        </Box>

        {/* KM End */}
        <Box style={{
          background: 'white', borderRadius: 14, padding: 14,
          boxShadow: COLORS.SHADOW_CARD,
          borderLeft: `4px solid ${kmError ? COLORS.ERROR : COLORS.WARNING}`,
        }}>
          <Text bold style={{ fontSize: 14, color: COLORS.TEXT, marginBottom: 8 }}>
            Số KM kết thúc <Text style={{ color: COLORS.ERROR, display: 'inline' }}>*</Text>
          </Text>
          <Input
            type="number"
            inputMode="numeric"
            placeholder={trip.kmStart ? `Phải > ${trip.kmStart.toLocaleString('vi-VN')}` : 'Nhập KM'}
            value={kmEnd}
            onChange={e => { setKmEnd(e.target.value); setKmError(''); }}
            status={kmError ? 'error' : ''}
            errorText={kmError}
          />
          {totalKm !== null && totalKm > 0 && (
            <Box style={{ background: COLORS.BG_SUCCESS, borderRadius: 8, padding: '6px 12px', marginTop: 8, textAlign: 'center' }}>
              <Text bold style={{ color: COLORS.SUCCESS, fontSize: 15 }}>🛣️ Tổng: {totalKm.toLocaleString('vi-VN')} km</Text>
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
            <img src={kmPhoto} alt="KM cuối" style={{ width: '100%', maxHeight: 140, objectFit: 'cover', borderRadius: 10, marginBottom: 8 }} />
          ) : kmPhoto === 'captured' ? (
            <Box style={{ background: COLORS.BG_SUCCESS, borderRadius: 10, padding: 10, textAlign: 'center', marginBottom: 8 }}>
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

        {/* Additional info — compact 2 fields */}
        <Box style={{ background: 'white', borderRadius: 14, padding: 14, boxShadow: COLORS.SHADOW_CARD }}>
          <Box style={{ marginBottom: 10 }}>
            <Input
              label="💰 Chi phí phát sinh (VNĐ)"
              type="number"
              inputMode="numeric"
              placeholder="0"
              value={additionalCost}
              onChange={e => setAdditionalCost(e.target.value)}
            />
          </Box>
          <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED, marginBottom: 4 }}>💬 Ghi chú</Text>
          <textarea
            placeholder="Tình trạng xe, sự cố, ghi chú khác... (không bắt buộc)"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={2}
            style={{
              width: '100%', padding: '8px 10px', fontSize: 13,
              border: `1.5px solid ${COLORS.BORDER}`, borderRadius: 8,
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
            width: '100%', height: 50,
            background: submitting ? COLORS.BORDER : COLORS.WARNING,
            color: 'white', border: 'none', borderRadius: 14,
            fontSize: 17, fontWeight: 700,
          }}
        >
          {submitting ? '⏳ Đang xử lý...' : '🏁 HOÀN THÀNH CHUYẾN'}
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
