import { useState, useEffect } from 'react';
import { Box, Text, useNavigate } from 'zmp-ui';
import { notificationService } from '../services/notificationService';
import { COLORS } from '../constants/color';

const TYPE_ICON = {
  new_request: '📋',
  trip_assigned: '🚗',
  request_rejected: '❌',
  upcoming_trip: '⏰',
  route_changed: '⚠️',
};

const fmtAgo = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60000) return 'Vừa xong';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} phút trước`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} giờ trước`;
  return d.toLocaleDateString('vi-VN');
};

export default function NotificationBell({ role, userId }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const load = () => {
    const list = notificationService.getNotifications(role, userId);
    setNotifications(list || []);
    setUnreadCount(notificationService.getUnreadCount(role));
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [role, userId]);

  const handleClick = (noti) => {
    if (!noti.read) {
      notificationService.markRead(noti.id);
      load();
    }
    setOpen(false);
    if (noti.refType === 'request' && noti.refId) {
      navigate(`/${role}/request/${noti.refId}`);
    } else if (noti.refType === 'trip' && noti.refId) {
      navigate(`/${role}/trip/${noti.refId}`);
    }
  };

  const handleMarkAllRead = (e) => {
    e.stopPropagation();
    notificationService.markAllRead();
    load();
  };

  return (
    <Box style={{ position: 'relative' }}>
      {/* Bell icon */}
      <Box
        onClick={() => { load(); setOpen(!open); }}
        style={{
          width: 36, height: 36, borderRadius: '50%',
          background: unreadCount > 0 ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', position: 'relative',
        }}
      >
        <Text style={{ fontSize: 20 }}>🔔</Text>
        {unreadCount > 0 && (
          <Box style={{
            position: 'absolute', top: -2, right: -2,
            minWidth: 18, height: 18, borderRadius: 9,
            background: '#FF3B30', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            padding: '0 4px', border: '2px solid white',
          }}>
            <Text style={{ color: 'white', fontSize: 10, fontWeight: 700, lineHeight: 1 }}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </Text>
          </Box>
        )}
      </Box>

      {/* Dropdown */}
      {open && (
        <>
          {/* Backdrop */}
          <Box
            onClick={() => setOpen(false)}
            style={{
              position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
              zIndex: 998, background: 'rgba(0,0,0,0.15)',
            }}
          />
          <Box style={{
            position: 'fixed', top: 'calc(var(--zaui-safe-area-inset-top, 0px) + 48px)',
            right: 8, left: 8,
            maxHeight: '60vh', overflowY: 'auto',
            background: 'white', borderRadius: 16,
            boxShadow: '0 8px 30px rgba(0,0,0,0.18)',
            zIndex: 999,
          }}>
            {/* Header */}
            <Box style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '14px 16px 8px', borderBottom: `1px solid ${COLORS.BORDER_LIGHT}`,
              position: 'sticky', top: 0, background: 'white', borderRadius: '16px 16px 0 0',
            }}>
              <Text bold style={{ fontSize: 16, color: COLORS.TEXT }}>Thông báo</Text>
              {unreadCount > 0 && (
                <Text onClick={handleMarkAllRead}
                  style={{ fontSize: 12, color: COLORS.PRIMARY, cursor: 'pointer', fontWeight: 600 }}>
                  Đọc tất cả
                </Text>
              )}
            </Box>

            {/* List */}
            <Box style={{ padding: '4px 8px 8px' }}>
              {notifications.length === 0 ? (
                <Box style={{ textAlign: 'center', padding: '32px 16px' }}>
                  <Text style={{ fontSize: 32 }}>🔔</Text>
                  <Text style={{ color: COLORS.TEXT_MUTED, fontSize: 13, marginTop: 6 }}>Chưa có thông báo</Text>
                </Box>
              ) : (
                notifications.slice(0, 20).map(noti => (
                  <Box
                    key={noti.id}
                    onClick={() => handleClick(noti)}
                    style={{
                      display: 'flex', gap: 10, alignItems: 'flex-start',
                      padding: '10px 8px', borderRadius: 10, marginBottom: 2,
                      cursor: 'pointer',
                      background: noti.read ? 'transparent' : COLORS.BG_PRIMARY,
                    }}
                  >
                    <Text style={{ fontSize: 18, flexShrink: 0 }}>{TYPE_ICON[noti.type] || '🔔'}</Text>
                    <Box style={{ flex: 1, minWidth: 0 }}>
                      <Text bold style={{ fontSize: 13, color: COLORS.TEXT, marginBottom: 1 }}>{noti.title}</Text>
                      <Text style={{ fontSize: 12, color: COLORS.TEXT_SECONDARY, marginBottom: 2 }}>{noti.body}</Text>
                      <Text style={{ fontSize: 11, color: COLORS.TEXT_MUTED }}>{fmtAgo(noti.createdAt)}</Text>
                    </Box>
                    {!noti.read && (
                      <Box style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS.PRIMARY, flexShrink: 0, marginTop: 4 }} />
                    )}
                  </Box>
                ))
              )}
            </Box>
          </Box>
        </>
      )}
    </Box>
  );
}
