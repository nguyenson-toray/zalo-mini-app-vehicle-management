import { useState, useEffect } from 'react';
import { Box, Button, List, Page, Sheet, Spinner, Text, useNavigate, useParams, useSnackbar } from 'zmp-ui';
import { requestService, tripService } from '../../services/tripService';
import { VEHICLES, DRIVERS } from '../../constants/vehicles';
import { COLORS } from '../../constants/color';
import StatusBadge from '../../components/StatusBadge';
import AppHeader from '../../components/AppHeader';
export default function DispatcherRequestDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { openSnackbar } = useSnackbar();
  const [request, setRequest] = useState(null);
  const [todayTrips, setTodayTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectSheet, setRejectSheet] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [assignSheet, setAssignSheet] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    const [req, trips] = await Promise.all([
      requestService.getRequestById(id),
      tripService.getTodayTrips(),
    ]);
    setRequest(req);
    setTodayTrips(trips.filter(t => t.status !== 'cancelled' && t.status !== 'completed'));
    setLoading(false);
  };

  const handleRejectSubmit = async () => {
    if (!rejectReason.trim()) {
      openSnackbar({ text: 'Vui lòng nhập lý do', type: 'error', duration: 2000 });
      return;
    }
    const result = await requestService.rejectRequest(id, rejectReason);
    if (result.success) {
      openSnackbar({ text: 'Đã từ chối yêu cầu', type: 'success', duration: 2000 });
      setRejectSheet(false);
      setRejectReason('');
      loadData();
    }
  };

  const handleAssignToTrip = async (tripId) => {
    const result = await requestService.assignRequestToTrip(id, tripId);
    if (result.success) {
      openSnackbar({ text: 'Đã xếp vào chuyến', type: 'success', duration: 2000 });
      setAssignSheet(false);
      loadData();
    } else {
      openSnackbar({ text: result.error || 'Thất bại', type: 'error', duration: 2000 });
    }
  };

  const handleCreateTrip = () => {
    navigate('/dispatcher/trip/create', { state: { requestIds: [id], requests: request ? [request] : [] } });
  };

  if (loading) return (
    <Page><Box style={{ textAlign: 'center', padding: '60px 0' }}><Spinner /></Box></Page>
  );

  if (!request) return (
    <Page>
      <Box style={{ textAlign: 'center', padding: '60px 20px' }}>
        <Text style={{ fontSize: '36px' }}>😕</Text>
        <Text style={{ color: COLORS.TEXT_SECONDARY, marginTop: '8px' }}>Không tìm thấy yêu cầu</Text>
        <Button onClick={() => navigate(-1)} style={{ marginTop: '16px', background: COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: '10px' }}>
          Quay lại
        </Button>
      </Box>
    </Page>
  );

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        title="Chi tiết yêu cầu"
        onBack={() => navigate(-1)}
      />

      <Box style={{ padding: '16px', paddingBottom: '100px' }}>
        {/* Request info */}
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
            ['Từ', request.fromLocation],
            ['Đến', request.toLocation],
            ['Mục đích', request.purpose],
            ['Số người đi kèm', request.passengerCount === 0 ? '0 (tài xế đi một mình)' : `${request.passengerCount} người`],
            request.notes ? ['Ghi chú', request.notes] : null,
            ['Gửi lúc', request.submitTime ? new Date(request.submitTime).toLocaleString('vi-VN') : '—'],
          ].filter(Boolean).map(([lbl, val]) => (
            <Box key={lbl} style={{ display: 'flex', marginBottom: '8px', gap: '8px' }}>
              <Text style={{ fontSize: '13px', color: COLORS.TEXT_SECONDARY, minWidth: '110px', flexShrink: 0 }}>{lbl}:</Text>
              <Text style={{ fontSize: '14px', color: COLORS.TEXT, flex: 1 }}>{val}</Text>
            </Box>
          ))}
        </Box>

        {/* Rejection reason */}
        {request.status === 'rejected' && (
          <Box style={{ background: COLORS.BG_ERROR, borderRadius: '12px', padding: '14px', marginBottom: '16px' }}>
            <Text bold style={{ color: COLORS.ERROR, fontSize: '14px', marginBottom: '4px' }}>❌ Lý do từ chối</Text>
            <Text style={{ color: COLORS.ERROR, fontSize: '14px' }}>{request.rejectionReason}</Text>
          </Box>
        )}

        {/* Actions */}
        {(request.status === 'pending' || request.status === 'approved') && (
          <Box style={{ background: 'white', borderRadius: '12px', padding: '16px', marginBottom: '16px', boxShadow: COLORS.SHADOW_CARD }}>

            <Box style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Button
                onClick={handleCreateTrip}
                style={{ background: COLORS.SUCCESS, color: 'white', border: 'none', borderRadius: '12px', height: '48px' }}
              >
                🚗 Tạo chuyến & xếp xe
              </Button>
              <Button
                onClick={() => setAssignSheet(true)}
                style={{ background: COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: '12px', height: '48px' }}
              >
                📋 Gom vào chuyến có sẵn
              </Button>
              <Button
                onClick={() => setRejectSheet(true)}
                style={{ background: 'white', color: COLORS.ERROR, border: `1.5px solid ${COLORS.ERROR}`, borderRadius: '12px', height: '48px' }}
              >
                ❌ Từ chối yêu cầu
              </Button>
            </Box>
          </Box>
        )}
      </Box>

      {/* Reject Sheet */}
      <Sheet
        visible={rejectSheet}
        onClose={() => { setRejectSheet(false); setRejectReason(''); }}
        title="Lý do từ chối"
        height={300}
        swipeToClose
      >
        <Box style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <textarea
            placeholder="Nhập lý do từ chối..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
            maxLength={200}
            style={{
              width: '100%', padding: '10px 12px', borderRadius: '10px',
              border: `1.5px solid ${COLORS.BORDER}`, fontSize: '14px', fontFamily: 'inherit',
              resize: 'none', boxSizing: 'border-box', outline: 'none',
            }}
          />
          <Box style={{ display: 'flex', gap: '8px' }}>
            <Button
              onClick={() => { setRejectSheet(false); setRejectReason(''); }}
              style={{ flex: 1, background: COLORS.BG_PAGE, color: COLORS.TEXT_SECONDARY, border: 'none', borderRadius: '12px', height: '44px' }}
            >
              Hủy
            </Button>
            <Button
              onClick={handleRejectSubmit}
              style={{ flex: 1, background: COLORS.ERROR, color: 'white', border: 'none', borderRadius: '12px', height: '44px' }}
            >
              Từ chối
            </Button>
          </Box>
        </Box>
      </Sheet>

      {/* Assign Sheet */}
      <Sheet
        visible={assignSheet}
        onClose={() => setAssignSheet(false)}
        title="Chọn chuyến xe"
        height={400}
        swipeToClose
      >
        {todayTrips.length === 0 ? (
          <Box style={{ textAlign: 'center', padding: '32px 0' }}>
            <Text style={{ color: COLORS.TEXT_SECONDARY, fontSize: '14px' }}>Không có chuyến nào hôm nay</Text>
            <Button
              onClick={() => { setAssignSheet(false); handleCreateTrip(); }}
              style={{ marginTop: '12px', background: COLORS.SUCCESS, color: 'white', border: 'none', borderRadius: '12px' }}
            >
              + Tạo chuyến mới
            </Button>
          </Box>
        ) : (
          <List>
            {todayTrips.map(trip => {
              const vehicle = VEHICLES.find(v => v.id === trip.vehicleId);
              const driver = DRIVERS.find(d => d.id === trip.driverId);
              return (
                <List.Item
                  key={trip.id}
                  title={`${trip.departTime} • ${vehicle?.name || 'Xe?'} • ${driver?.name || 'Tài xế?'}`}
                  subtitle={`${trip.fromLocation} → ${trip.toLocation}`}
                  suffix={<Text style={{ fontSize: '18px', color: COLORS.PRIMARY }}>›</Text>}
                  onClick={() => handleAssignToTrip(trip.id)}
                />
              );
            })}
          </List>
        )}
      </Sheet>

    </Page>
  );
}
