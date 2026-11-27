import { useState, useEffect, useRef } from 'react';
import { Box, Button, Input, Modal, Page, Spinner, Text, useNavigate, useParams, useSnackbar } from 'zmp-ui';
import { openChat } from 'zmp-sdk/apis';
import AppHeader from '../../components/AppHeader';
import { authService } from '../../services/authService';
import { requestService } from '../../services/tripService';
import { COLORS } from '../../constants/color';

const getPlus30Min = () => {
  const d = new Date(Date.now() + 30 * 60 * 1000);
  return {
    date: d.toISOString().split('T')[0],
    time: d.toTimeString().slice(0, 5),
  };
};

export default function RequestForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { openSnackbar } = useSnackbar();
  const user = authService.getCurrentUser();
  const isEdit = !!id;

  const { date: defaultDate, time: defaultTime } = getPlus30Min();

  // Nhân viên: nếu đã khớp từ sync_zalo_profile → khoá ô
  const hasEmployee = !!(user?.employee);
  const [form, setForm] = useState({
    departDate: defaultDate,
    departTime: defaultTime,
    returnTime: '',
    fromLocation: 'Công ty',
    toLocation: '',
    purpose: '',
    passengerCount: 1,
    notes: '',
    employeeName: user?.employeeName || user?.name || '',
  });
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const dispatcherZaloId = user?.dispatcherZaloId || null;
  const dispatcherName = user?.dispatcherName || 'Điều hành';
  const [notifyModal, setNotifyModal] = useState(null); // { recipient, message, targetId }
  const [countdown, setCountdown] = useState(0);
  const notifyDone = useRef(false);

  const handleNotify = async () => {
    if (!notifyModal || notifyDone.current) return;
    notifyDone.current = true;
    try { await openChat({ type: 'user', id: String(notifyModal.targetId), message: notifyModal.message }); } catch (_) {}
    setNotifyModal(null);
    navigate('/requester');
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

  useEffect(() => {
    if (!user) { navigate('/'); return; }
    if (isEdit) loadRequest();
  }, [id]);

  const loadRequest = async () => {
    const req = await requestService.getRequestById(id);
    if (!req) { navigate(-1); return; }
    if (req.status !== 'pending') {
      openSnackbar({ text: 'Yêu cầu đã được xử lý, không thể sửa', type: 'error', duration: 2500 });
      navigate(-1);
      return;
    }
    const dt = req.requestTime ? new Date(req.requestTime) : new Date();
    const rt = req.returnTime ? new Date(req.returnTime) : null;
    setForm({
      departDate: dt.toISOString().split('T')[0],
      departTime: dt.toTimeString().slice(0, 5),
      returnTime: rt ? rt.toTimeString().slice(0, 5) : '',
      fromLocation: req.fromLocation || 'Công ty',
      toLocation: req.toLocation || '',
      purpose: req.purpose || '',
      passengerCount: req.passengerCount ?? 1,
      notes: req.notes || '',
    });
    setLoading(false);
  };

  const setField = (key, value) => {
    setForm(f => ({ ...f, [key]: value }));
    setErrors(e => ({ ...e, [key]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!hasEmployee && !form.employeeName.trim()) e.employeeName = 'Vui lòng nhập tên';
    if (!form.toLocation.trim()) e.toLocation = 'Vui lòng nhập địa điểm đến';
    if (!form.purpose.trim()) e.purpose = 'Vui lòng nhập mục đích';
    if (form.returnTime && form.returnTime <= form.departTime) {
      e.returnTime = 'Thời gian về phải sau giờ khởi hành';
    }
    return e;
  };

  const chatMessage = `Yêu cầu xe ${form.departDate} ${form.departTime}\n${form.fromLocation} → ${form.toLocation}\nMục đích: ${form.purpose}`;

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    setSubmitting(true);

    const requestTime = `${form.departDate}T${form.departTime}:00`;
    // employee = mã NV mới (TIQN-1405) từ sync_zalo_profile, dùng cho employee_id_display
    // Nếu chưa khớp NV: dùng employeeId cũ (zaloUserId) hoặc form nhập tay
    const payload = {
      employeeId: user?.employee || user?.employeeId || user?.zaloUserId || '',
      employeeName: hasEmployee ? (user.employeeName || user.name) : (form.employeeName || user?.name || ''),
      zaloUserId: user?.zaloUserId || null,
      requestTime,
      returnTime: form.returnTime ? `${form.departDate}T${form.returnTime}:00` : null,
      fromLocation: form.fromLocation,
      toLocation: form.toLocation,
      purpose: form.purpose,
      passengerCount: parseInt(form.passengerCount),
      notes: form.notes || '',
    };

    const result = isEdit
      ? await requestService.updateRequest(id, payload)
      : await requestService.submitRequest(payload);

    setSubmitting(false);
    if (result.success) {
      if (isEdit) {
        openSnackbar({ text: '✅ Đã cập nhật yêu cầu', type: 'success', duration: 3000 });
        navigate(`/requester/request/${id}`);
      } else {
        openSnackbar({ text: '✅ Gửi yêu cầu thành công!', type: 'success', duration: 2000 });
        if (dispatcherZaloId) {
          setNotifyModal({ recipient: dispatcherName, message: chatMessage, targetId: dispatcherZaloId });
        } else {
          setTimeout(() => navigate('/requester'), 1500);
        }
      }
    } else if (result.blocked) {
      // NV bị chặn giữa phiên (403) → quay về trang chính để hiện màn blocked
      openSnackbar({ text: result.message || 'Tài khoản không còn hiệu lực', type: 'error', duration: 3000 });
      navigate('/');
    } else {
      openSnackbar({ text: result.error || 'Có lỗi xảy ra', type: 'error', duration: 3000 });
    }
  };

  if (loading) return (
    <Page>
      <AppHeader gradient={COLORS.HEADER_GRADIENT} title={isEdit ? '✏️ Sửa yêu cầu xe' : '📤 Gửi yêu cầu xe'} onBack={() => navigate(-1)} />
      <Box style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}><Spinner /></Box>
    </Page>
  );

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        title={isEdit ? '✏️ Sửa yêu cầu xe' : '📤 Chi tiết yêu cầu xe'}
        onBack={() => navigate(-1)}
      />

      <Box style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '12px', paddingBottom: '80px' }}>

        {/* Thông tin nhân viên */}
        <Box style={{ background: 'white', borderRadius: '12px', padding: '14px', boxShadow: '0 1px 6px rgba(0,0,0,0.07)' }}>
          <Text bold style={{ fontSize: '14px', color: '#141415', marginBottom: '12px' }}>👤 Người yêu cầu</Text>
          {hasEmployee ? (
            <>
              <Box style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                <Box style={{ flex: 1 }}>
                  <Text style={{ fontSize: '12px', color: '#767A7F', marginBottom: '4px' }}>Mã nhân viên</Text>
                  <Box style={{ padding: '10px 12px', borderRadius: '10px', background: '#F4F5F6', border: '1.5px solid #e0e0e0' }}>
                    <Text style={{ fontSize: '14px', color: '#333' }}>{user.employee}</Text>
                  </Box>
                </Box>
                <Box style={{ flex: 2 }}>
                  <Text style={{ fontSize: '12px', color: '#767A7F', marginBottom: '4px' }}>Tên nhân viên</Text>
                  <Box style={{ padding: '10px 12px', borderRadius: '10px', background: '#F4F5F6', border: '1.5px solid #e0e0e0' }}>
                    <Text style={{ fontSize: '14px', color: '#333' }}>{user.employeeName || user.name}</Text>
                  </Box>
                </Box>
              </Box>
            </>
          ) : (
            <Input
              label="Tên người yêu cầu *"
              placeholder="Nhập họ tên"
              value={form.employeeName}
              onChange={e => setField('employeeName', e.target.value)}
            />
          )}
        </Box>

        {/* Time */}
        <Box style={{ background: 'white', borderRadius: '12px', padding: '14px', boxShadow: '0 1px 6px rgba(0,0,0,0.07)' }}>
          <Text bold style={{ fontSize: '14px', color: '#141415', marginBottom: '12px' }}>⏰ Thời gian</Text>

          <Box style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
            <Box style={{ flex: 1 }}>
              <Input label="Ngày khởi hành *" type="date"
                value={form.departDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => setField('departDate', e.target.value)}
              />
            </Box>
            <Box style={{ flex: 1 }}>
              <Input label="Giờ khởi hành *" type="time"
                value={form.departTime}
                onChange={e => setField('departTime', e.target.value)}
              />
            </Box>
          </Box>

          <Box style={{ display: 'flex', gap: '8px' }}>
            <Box style={{ flex: 1 }}>
              <Input label="Dự kiến hoàn thành " type="time"
                value={form.returnTime}
                onChange={e => setField('returnTime', e.target.value)}
                status={errors.returnTime ? 'error' : ''}
                errorText={errors.returnTime}
              />
            </Box>
            <Box style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
              <Text style={{ fontSize: '12px', color: '#767A7F' }}>Để trống nếu chưa biết</Text>
            </Box>
          </Box>

        </Box>

        {/* Route — using ZaUI Input */}
        <Box style={{ background: 'white', borderRadius: '12px', padding: '14px', boxShadow: '0 1px 6px rgba(0,0,0,0.07)' }}>
          <Text bold style={{ fontSize: '14px', color: '#141415', marginBottom: '12px' }}>📍 Địa điểm</Text>
          <Input
            label="Từ"
            placeholder="VD: Công ty, Nhà máy..."
            value={form.fromLocation}
            onChange={e => setField('fromLocation', e.target.value)}
            clearable
          />
          <Box style={{ marginTop: '8px' }}>
            <Input
              label="Đến *"
              placeholder="VD: Tịnh Khê, UBND Tỉnh, Sân bay..."
              value={form.toLocation}
              onChange={e => setField('toLocation', e.target.value)}
              status={errors.toLocation ? 'error' : ''}
              errorText={errors.toLocation}
              clearable
            />
          </Box>
        </Box>

        {/* Details */}
        <Box style={{ background: 'white', borderRadius: '12px', padding: '14px', boxShadow: '0 1px 6px rgba(0,0,0,0.07)' }}>
          <Text style={{ fontSize: '13px', fontWeight: 600, color: '#444', marginBottom: '6px' }}>
            Mục đích chuyến đi <Text style={{ color: '#FF3B30', display: 'inline' }}>*</Text>
          </Text>
          <textarea
            value={form.purpose}
            onChange={e => setField('purpose', e.target.value)}
            placeholder="Họp, công tác, đón khách, lấy tài liệu..."
            rows={2}
            style={{
              width: '100%', padding: '10px 12px', borderRadius: '10px',
              border: `1.5px solid ${errors.purpose ? '#FF3B30' : '#e0e0e0'}`,
              fontSize: '14px', outline: 'none', resize: 'none',
              boxSizing: 'border-box', fontFamily: 'inherit', color: '#333',
              background: errors.purpose ? '#FFEBEE' : 'white', marginBottom: '4px',
            }}
          />
          {errors.purpose && <Text style={{ fontSize: '12px', color: '#FF3B30' }}>{errors.purpose}</Text>}

          <Box style={{ marginTop: '12px', marginBottom: '4px' }}>
            <Text style={{ fontSize: '13px', fontWeight: 600, color: '#444', marginBottom: '8px' }}>Số người đi kèm</Text>
            <Box style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Button
                onClick={() => setField('passengerCount', Math.max(0, form.passengerCount - 1))}
                style={{ width: '36px', height: '36px', background: '#F4F5F6', color: '#333', border: 'none', borderRadius: '8px', fontSize: '20px' }}
              >−</Button>
              <Text bold style={{ fontSize: '22px', minWidth: '30px', textAlign: 'center', color: form.passengerCount === 0 ? '#767A7F' : '#141415' }}>
                {form.passengerCount}
              </Text>
              <Button
                onClick={() => setField('passengerCount', form.passengerCount + 1)}
                style={{ width: '36px', height: '36px', background: '#F4F5F6', color: '#333', border: 'none', borderRadius: '8px', fontSize: '20px' }}
              >+</Button>
              <Text style={{ fontSize: '13px', color: '#767A7F' }}>người</Text>
            </Box>
            {form.passengerCount === 0 && (
              <Text style={{ fontSize: '12px', color: '#FFA000', marginTop: '4px' }}>
                🚗 Tài xế đi một mình (lấy hàng, tài liệu, v.v.)
              </Text>
            )}
          </Box>

          <Box style={{ marginTop: '12px' }}>
            <Text style={{ fontSize: '13px', fontWeight: 600, color: '#444', marginBottom: '6px' }}>Ghi chú thêm</Text>
            <textarea
              value={form.notes}
              onChange={e => setField('notes', e.target.value)}
              placeholder="Thông tin thêm cho điều hành (không bắt buộc)..."
              rows={2}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: '10px',
                border: '1.5px solid #e0e0e0', fontSize: '14px', outline: 'none',
                resize: 'none', boxSizing: 'border-box', fontFamily: 'inherit', color: '#333',
              }}
            />
          </Box>

        </Box>
        <Box style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '12px 16px', background: 'white', boxShadow: '0 -2px 12px rgba(0,0,0,0.1)' }}>
          <Button
            onClick={handleSubmit}
            loading={submitting}
            style={{
              width: '100%', height: '50px', background: COLORS.PRIMARY, color: 'white',
              border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: 700,
            }}
          >
            {isEdit ? '💾 Cập nhật yêu cầu' : '📤 Gửi yêu cầu'}
          </Button>
        </Box>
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
            <Box style={{ background: '#F0F2F5', borderRadius: 10, padding: '10px 12px' }}>
              <Text style={{ fontSize: 13, color: '#333', whiteSpace: 'pre-line' }}>
                {notifyModal.message}
              </Text>
            </Box>
          </Box>
        )}
      </Modal>
    </Page>
  );
}
