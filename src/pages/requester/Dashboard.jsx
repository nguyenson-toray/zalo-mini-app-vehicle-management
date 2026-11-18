import { useState, useEffect, useCallback } from 'react';
import { Box, Button, Icon, Page, Text, Input, useNavigate, useSnackbar } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import StatusBadge from '../../components/StatusBadge';
import { SkeletonList } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import PullToRefresh from '../../components/PullToRefresh';
import { authService } from '../../services/authService';
import { requestService } from '../../services/tripService';
import { COLORS } from '../../constants/color';
import RegisterButton from '../../components/RegisterButton';
import LegalLinks from '../../components/LegalLinks';
import useZaloId from '../../hooks/useZaloId';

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
  const zaloUserId = useZaloId();

  // canRequest: cho đặt xe nếu cờ bật HOẶC đã khớp nhân viên
  const canRequest = user?.allowUnmatchedRequests || !!user?.employee;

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
        userId={zaloUserId}
        userPhone={user?.phone}
        userAvatar={user?.avatarUrl || user?.avatar}
        userZaloAvatar={user?.zaloAvatar}
        userInitials={user?.initials}
        userEmployee={user?.employee}
        onCopyId={() => openSnackbar({ text: 'Đã copy ID!', type: 'success', duration: 1500 })}
      />

      <PullToRefresh onRefresh={loadRequests}>
      <Box style={{ padding: '12px 16px', paddingBottom: 80 }}>
        <LegalLinks />
        <RegisterButton onDone={loadRequests} />
        {/* Date picker */}
        <Input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          style={{ marginBottom: '12px' }}
        />

        {/* Request list */}
        {loading ? (
          <SkeletonList count={3} lines={2} />
        ) : filtered.length === 0 ? (
          <EmptyState type="noRequests" subtitle="Không có yêu cầu nào trong ngày này" />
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
      </PullToRefresh>

      {/* Floating add button — ẩn khi allow_unmatched_requests=false và chưa khớp NV */}
      {canRequest && (
        <Box style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '12px 16px', background: 'white', boxShadow: '0 -2px 12px rgba(0,0,0,0.1)' }}>
          <Button
            onClick={() => navigate('/requester/request')}
            style={{ width: '100%', height: '50px', background: COLORS.PRIMARY, color: 'white', borderRadius: 12, fontSize: '16px', fontWeight: 700 }}
            prefixIcon={<Icon icon="zi-plus" size={18} />}
          >
            Tạo yêu cầu xe mới
          </Button>
        </Box>
      )}
    </Page>
  );
}

