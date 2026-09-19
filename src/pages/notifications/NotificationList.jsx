import { useState, useEffect } from 'react';
import { Box, Button, Page, Spinner, Text, useNavigate } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import { notificationService } from '../../services/notificationService';
import { authService } from '../../services/authService';
import { COLORS } from '../../constants/color';

const TYPE_ICON = {
  new_request: '📋',
  trip_assigned: '🚗',
  request_rejected: '❌',
  upcoming_trip: '⏰',
  route_changed: '⚠️',
};

const fmt = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60000) return 'Vừa xong';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} phút trước`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} giờ trước`;
  return d.toLocaleDateString('vi-VN');
};

export default function NotificationList() {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    load();
  }, []);

  const load = () => {
    const list = notificationService.getNotifications(user?.role, user?.employeeId);
    setNotifications(list);
  };

  const handleRead = (notif) => {
    notificationService.markRead(notif.id);
    load();
    // Navigate to related item
    if (notif.refType === 'request') {
      const path = user?.role === 'dispatcher'
        ? `/dispatcher/request/${notif.refId}`
        : `/requester/request/${notif.refId}`;
      navigate(path);
    } else if (notif.refType === 'trip') {
      const path = user?.role === 'driver'
        ? `/driver/trip/${notif.refId}`
        : `/dispatcher/trip/${notif.refId}`;
      navigate(path);
    }
  };

  const handleMarkAllRead = () => {
    notificationService.markAllRead();
    load();
  };

  const unread = notifications.filter(n => !n.read).length;

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        title={`🔔 Thông báo${unread > 0 ? ` (${unread})` : ''}`}
        onBack={() => navigate(-1)}
        rightContent={unread > 0 ? (
          <Button
            onClick={handleMarkAllRead}
            style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none', borderRadius: 8, fontSize: 12, padding: '6px 10px' }}
          >
            Đọc tất cả
          </Button>
        ) : null}
      />

      <Box style={{ padding: '10px 14px' }}>
        {notifications.length === 0 ? (
          <Box style={{ textAlign: 'center', padding: '60px 20px' }}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>🔔</Text>
            <Text bold style={{ color: COLORS.TEXT_SECONDARY, fontSize: 15, marginBottom: 6 }}>Chưa có thông báo</Text>
            <Text style={{ color: COLORS.TEXT_MUTED, fontSize: 13 }}>Thông báo sẽ hiển thị ở đây</Text>
          </Box>
        ) : (
          notifications.map(notif => (
            <Box
              key={notif.id}
              onClick={() => handleRead(notif)}
              style={{
                background: notif.read ? 'white' : COLORS.BG_PRIMARY,
                borderRadius: 14, padding: '12px 14px',
                marginBottom: 8, cursor: 'pointer',
                boxShadow: COLORS.SHADOW_CARD,
                borderLeft: `4px solid ${notif.read ? COLORS.BORDER : COLORS.PRIMARY}`,
                display: 'flex', gap: 12, alignItems: 'flex-start',
              }}
            >
              <Text style={{ fontSize: 24, flexShrink: 0 }}>
                {TYPE_ICON[notif.type] || '🔔'}
              </Text>
              <Box style={{ flex: 1 }}>
                <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 2 }}>
                  <Text bold style={{ fontSize: 13, color: COLORS.TEXT, flex: 1, marginRight: 6 }}>{notif.title}</Text>
                  {!notif.read && (
                    <Box style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS.PRIMARY, flexShrink: 0, marginTop: 3 }} />
                  )}
                </Box>
                <Text style={{ fontSize: 12, color: COLORS.TEXT_SECONDARY, marginBottom: 4 }}>{notif.body}</Text>
                <Text style={{ fontSize: 11, color: COLORS.TEXT_MUTED }}>{fmt(notif.createdAt)}</Text>
              </Box>
            </Box>
          ))
        )}
      </Box>

    </Page>
  );
}
