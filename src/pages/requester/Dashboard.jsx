import { useState, useEffect, useCallback } from 'react';
import { Box, Button, Icon, Page, Spinner, Text, Input, useNavigate, useSnackbar } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import NotificationBell from '../../components/NotificationBell';
import StatusBadge from '../../components/StatusBadge';
import { authService } from '../../services/authService';
import { requestService } from '../../services/tripService';
import { COLORS } from '../../constants/color';

const fmtTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';

const toDateStr = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};

export default function RequesterDashboard() {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const user = authService.getCurrentUser();

  const [selectedDate, setSelectedDate] = useState(toDateStr(new Date()));
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { navigate('/'); return; }
    loadRequests();
  }, []);

  const loadRequests = useCallback(async () => {
    if (!user?.employeeId) { setLoading(false); return; }
    setLoading(true);
    const result = await requestService.getMyRequests(user.employeeId);
    setRequests(Array.isArray(result) ? result : []);
    setLoading(false);
  }, [user?.employeeId]);

  const handleDelete = async (id) => {
    const res = await requestService.cancelRequest(id);
    if (res?.success) {
      openSnackbar({ text: 'Đã hủy yêu cầu', type: 'success' });
      loadRequests();
    } else {
      openSnackbar({ text: res?.error || 'Không thể hủy yêu cầu', type: 'error' });
    }
  };

  const filtered = requests.filter(r => {
    if (!r.requestTime) return false;
    return r.requestTime.startsWith(selectedDate);
  });

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        subtitle="QUẢN LÝ XE - TIQN"
        userName={user?.name || 'Nhân viên'}
        roleLabel="Nhân viên"
        rightContent={<NotificationBell role="requester" userId={user?.employeeId} />}
      />

      <Box style={{ padding: '12px 16px', paddingBottom: 80 }}>
        {/* Date picker */}
        <Input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          style={{ marginBottom: '12px' }}
        />

        {/* Request list */}
        {loading ? (
          <Box style={{ textAlign: 'center', padding: '40px 0' }}>
            <Spinner />
          </Box>
        ) : filtered.length === 0 ? (
          <Box style={{ textAlign: 'center', padding: '48px 20px' }}>
            <Text style={{ fontSize: 40, marginBottom: 8 }}>📭</Text>
            <Text style={{ color: COLORS.TEXT_SECONDARY, fontSize: 14 }}>
              Không có yêu cầu nào trong ngày này
            </Text>
          </Box>
        ) : (
          filtered.map(req => (
            <Box
              key={req.id}
              style={{
                background: 'white',
                borderRadius: 14,
                padding: '14px',
                marginBottom: 10,
                boxShadow: COLORS.SHADOW_CARD,
                border: `1px solid ${COLORS.BORDER}`,
              }}
            >
              {/* Top row: route + status */}
              <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <Box style={{ flex: 1, marginRight: 8 }} onClick={() => navigate(`/requester/request/${req.id}`)}>
                  <Text bold style={{ fontSize: 14, color: COLORS.TEXT }}>
                    {req.fromLocation} → {req.toLocation}
                  </Text>
                </Box>
                <StatusBadge status={req.status} type="request" size="sm" />
              </Box>

              {/* Time row */}
              <Box style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Icon icon="zi-clock-1" size={14} style={{ color: COLORS.TEXT_MUTED }} />
                <Text style={{ fontSize: 13, color: COLORS.TEXT_SECONDARY }}>
                  {fmtTime(req.requestTime)}
                  {req.returnTime ? ` - ${fmtTime(req.returnTime)}` : ''}
                </Text>
              </Box>

              {/* Purpose */}
              {req.purpose && (
                <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED, marginBottom: 6 }}>
                  {req.purpose}
                </Text>
              )}

              {/* Actions for pending requests */}
              {req.status === 'pending' && (
                <Box style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6, borderTop: `1px solid ${COLORS.BORDER}`, paddingTop: 8 }}>
                  <Button
                    size="small"
                    variant="tertiary"
                    onClick={() => navigate(`/requester/request/${req.id}/edit`)}
                    style={{ fontSize: 13, color: COLORS.PRIMARY, padding: '4px 10px' }}
                    prefixIcon={<Icon icon="zi-edit" size={16} />}
                  >
                    Sửa
                  </Button>
                  <Button
                    size="small"
                    variant="tertiary"
                    onClick={() => handleDelete(req.id)}
                    style={{ fontSize: 13, color: COLORS.ERROR, padding: '4px 10px' }}
                    prefixIcon={<Icon icon="zi-delete" size={16} />}
                  >
                    Hủy
                  </Button>
                </Box>
              )}
            </Box>
          ))
        )}
      </Box>

      {/* Floating add button */}
      <Box
        // onClick={() => navigate('/requester/request')}
        style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '12px 16px', background: 'white', boxShadow: '0 -2px 12px rgba(0,0,0,0.1)' }}>
        <Button
          onClick={() => navigate('/requester/request')}
          style={{ width: '100%', height: '50px', background: COLORS.PRIMARY, color: 'white', borderRadius: 12, fontSize: '16px', fontWeight: 700, }}
          prefixIcon={<Icon icon="zi-plus" size={18} />}
        >
          Tạo yêu cầu xe mới
        </Button>
      </Box>
    </Page>
  );
}

