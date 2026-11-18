import { useState, useEffect } from 'react';
import { Box, Button, Modal, Page, Spinner, Text, useNavigate, useParams, useSnackbar } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import { requestService, tripService } from '../../services/tripService';
import { DRIVERS, VEHICLES } from '../../constants/vehicles';
import { findVehicle, findDriver, getVehicleDisplay, getDriverDisplay } from '../../utils/vehicleLookup';
import StatusBadge from '../../components/StatusBadge';
import { COLORS } from '../../constants/color';

const TimelineStep = ({ icon, label, time, active, done }) => (
  <Box style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', marginBottom: '16px' }}>
    <Box style={{
      width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0,
      background: done ? COLORS.SUCCESS : active ? COLORS.PRIMARY : COLORS.BORDER,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: '14px', color: done || active ? 'white' : COLORS.TEXT_MUTED,
    }}>
      {icon}
    </Box>
    <Box>
      <Text bold style={{ fontSize: '14px', color: done || active ? COLORS.TEXT : COLORS.TEXT_SECONDARY }}>{label}</Text>
      {time && <Text style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY }}>{new Date(time).toLocaleString('vi-VN')}</Text>}
    </Box>
  </Box>
);

export default function RequesterRequestDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { openSnackbar } = useSnackbar();
  const [request, setRequest] = useState(null);
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => { loadData(); }, [id]);

  const loadData = async () => {
    setLoading(true);
    const req = await requestService.getRequestById(id);
    setRequest(req);
    if (req?.assignedTripId) {
      const t = await tripService.getTripById(req.assignedTripId);
      setTrip(t);
    }
    setLoading(false);
  };

  const handleCancel = async () => {
    setCancelling(true);
    const result = await requestService.cancelRequest(id);
    setCancelling(false);
    setCancelConfirm(false);
    if (result.success) {
      openSnackbar({ text: 'Đã hủy yêu cầu', type: 'success', duration: 2000 });
      navigate('/requester/history');
    } else {
      openSnackbar({ text: result.error || 'Hủy thất bại', type: 'error', duration: 2500 });
    }
  };

  if (loading) return (
    <Page>
      <AppHeader gradient={COLORS.PRIMARY} title="Chi tiết yêu cầu" onBack={() => navigate(-1)} />
      <Box style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}><Spinner /></Box>
    </Page>
  );

  if (!request) return (
    <Page>
      <AppHeader gradient={COLORS.PRIMARY} title="Chi tiết yêu cầu" onBack={() => navigate(-1)} />
      <Box style={{ textAlign: 'center', padding: '60px 20px' }}>
        <Text style={{ fontSize: '36px' }}>😕</Text>
        <Text style={{ color: COLORS.TEXT_SECONDARY, marginTop: '8px' }}>Không tìm thấy yêu cầu</Text>
        <Button onClick={() => navigate(-1)} style={{ marginTop: '16px', background: COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: '10px' }}>Quay lại</Button>
      </Box>
    </Page>
  );

  const vehicle = trip ? findVehicle(VEHICLES, trip) : null;
  const driver  = trip ? findDriver(DRIVERS, trip) : null;
  const vDisplay = getVehicleDisplay(vehicle, trip || {});
  const dDisplay = getDriverDisplay(driver, trip || {});

  const isCancelled = request.status === 'cancelled';
  const steps = [
    { icon: '📝', label: 'Đã gửi yêu cầu', time: request.submitTime, done: true },
    ...(isCancelled
      ? [{ icon: '🚫', label: 'Đã hủy', done: true }]
      : [
          {
            icon: request.status === 'rejected' ? '❌' : '✅',
            label: request.status === 'rejected' ? 'Bị từ chối' : request.status === 'pending' ? 'Chờ duyệt' : 'Đã duyệt',
            time: request.status !== 'pending' ? request.createdAt : null,
            done: request.status !== 'pending', active: request.status === 'pending',
          },
          {
            icon: '🚗', label: 'Đã xếp xe',
            time: request.assignedTripId ? request.createdAt : null,
            done: request.status === 'assigned', active: request.status === 'approved',
          },
        ]
    ),
  ];

  return (
    <Page>
      <AppHeader gradient={COLORS.PRIMARY} title="Chi tiết yêu cầu" onBack={() => navigate(-1)} />

      <Box style={{ padding: '16px', paddingBottom: '24px' }}>
        {/* Info card */}
        <Box style={{ background: 'white', borderRadius: '12px', padding: '16px', marginBottom: '16px', boxShadow: COLORS.SHADOW_CARD }}>
          <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <Text bold style={{ fontSize: '16px', color: COLORS.TEXT }}>📋 Thông tin yêu cầu</Text>
            <StatusBadge status={request.status} type="request" size="sm" />
          </Box>
          {[
            request.employeeId
              ? ['Nhân viên', `${request.employeeId} — ${request.employeeName}`]
              : ['Người yêu cầu', request.employeeName],
            ['Giờ khởi hành', request.requestTime ? new Date(request.requestTime).toLocaleString('vi-VN') : '—'],
            request.returnTime ? ['Dự kiến về', new Date(request.returnTime).toLocaleString('vi-VN')] : null,
            ['Điểm đi', request.fromLocation],
            ['Điểm đến', request.toLocation],
            ['Mục đích', request.purpose],
            ['Số người đi kèm', request.passengerCount === 0 ? '0 (tài xế đi một mình)' : `${request.passengerCount} người`],
            request.notes ? ['Ghi chú', request.notes] : null,
          ].filter(Boolean).map(([lbl, val]) => (
            <Box key={lbl} style={{ display: 'flex', marginBottom: '8px', gap: '8px' }}>
              <Text style={{ fontSize: '13px', color: COLORS.TEXT_SECONDARY, minWidth: '110px', flexShrink: 0 }}>{lbl}:</Text>
              <Text style={{ fontSize: '14px', color: COLORS.TEXT, flex: 1 }}>{val}</Text>
            </Box>
          ))}
        </Box>

        {/* Rejection reason */}
        {request.status === 'rejected' && request.rejectionReason && (
          <Box style={{ background: COLORS.BG_ERROR, borderRadius: '12px', padding: '14px', marginBottom: '16px', border: `1px solid ${COLORS.ERROR}30` }}>
            <Text bold style={{ color: COLORS.ERROR, fontSize: '14px', marginBottom: '4px' }}>❌ Lý do từ chối</Text>
            <Text style={{ color: COLORS.ERROR, fontSize: '14px' }}>{request.rejectionReason}</Text>
          </Box>
        )}

        {/* Assigned trip info */}
        {trip && (
          <Box style={{ background: COLORS.BG_SUCCESS, borderRadius: '12px', padding: '16px', marginBottom: '16px', border: `1px solid ${COLORS.SUCCESS}30` }}>
            <Text bold style={{ color: COLORS.SUCCESS, fontSize: '14px', marginBottom: '10px' }}>🚗 Thông tin chuyến xe</Text>
            {[
              ['Xe', `${vDisplay.name}${vDisplay.plate ? ' • ' + vDisplay.plate : ''}`],
              ['Tài xế', dDisplay.name],
              ['SĐT', dDisplay.phone || '?'],
              ['Giờ khởi hành', trip.departTime],
            ].map(([lbl, val]) => (
              <Box key={lbl} style={{ display: 'flex', marginBottom: '6px', gap: '8px' }}>
                <Text style={{ fontSize: '13px', color: COLORS.TEXT_SECONDARY, minWidth: '100px', flexShrink: 0 }}>{lbl}:</Text>
                <Text bold style={{ fontSize: '14px', color: COLORS.SUCCESS }}>{val}</Text>
              </Box>
            ))}
          </Box>
        )}

        {/* Timeline */}
        <Box style={{ background: 'white', borderRadius: '12px', padding: '16px', marginBottom: '16px', boxShadow: COLORS.SHADOW_CARD }}>
          <Text bold style={{ fontSize: '16px', color: COLORS.TEXT, marginBottom: '14px' }}>📍 Trạng thái</Text>
          {steps.map((step, i) => <TimelineStep key={i} {...step} />)}
        </Box>

        {/* Actions */}
        {request.status === 'pending' && (
          <Box style={{ display: 'flex', gap: '8px' }}>
            <Button
              onClick={() => navigate(`/requester/request/${id}/edit`)}
              style={{ flex: 1, height: '48px', background: COLORS.BG_PRIMARY, color: COLORS.PRIMARY, border: `1.5px solid ${COLORS.PRIMARY}`, borderRadius: '12px', fontSize: '14px' }}
            >
              ✏️ Sửa yêu cầu
            </Button>
            <Button
              onClick={() => setCancelConfirm(true)}
              style={{ flex: 1, height: '48px', background: 'white', color: COLORS.ERROR, border: `1.5px solid ${COLORS.ERROR}`, borderRadius: '12px', fontSize: '14px' }}
            >
              🗑️ Hủy yêu cầu
            </Button>
          </Box>
        )}
      </Box>

      {/* Cancel — ZaUI Modal */}
      <Modal
        visible={cancelConfirm}
        title="Hủy yêu cầu xe?"
        onClose={() => setCancelConfirm(false)}
        actions={[
          { text: 'Không hủy', close: true },
          { text: cancelling ? '⏳ Đang hủy...' : 'Xác nhận hủy', highLight: true, onClick: handleCancel },
        ]}
      >
        Yêu cầu sẽ bị hủy và điều hành sẽ không xét duyệt nữa.
      </Modal>

    </Page>
  );
}
