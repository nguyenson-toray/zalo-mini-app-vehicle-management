import { Box, Text, Button } from 'zmp-ui';
import { COLORS } from '../constants/color';
import StatusBadge from './StatusBadge';
import ChatButton from './ChatButton';

const RequestCard = ({
  request,
  onReject,
  onAssign,
  onReopen,
  showActions = true,
  onClick,
  hideBorderLeft = false,
  selected = false,
}) => {
  const dateStr = request.requestTime
    ? new Date(request.requestTime).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
    : '';
  const timeStr = request.requestTime
    ? new Date(request.requestTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <Box
      onClick={onClick}
      style={{
        background: selected ? 'transparent' : COLORS.BG_WHITE,
        borderRadius: '14px',
        padding: '14px 16px',
        marginBottom: selected ? 0 : '10px',
        boxShadow: selected ? 'none' : COLORS.SHADOW_ELEVATED,
        cursor: onClick ? 'pointer' : 'default',
        ...(hideBorderLeft ? {} : {
          borderLeft: `4px solid ${request.status === 'pending' ? COLORS.WARNING :
              request.status === 'approved' ? COLORS.PRIMARY :
                request.status === 'assigned' ? COLORS.SUCCESS :
                  request.status === 'cancelled' ? COLORS.DISABLED : COLORS.ERROR
            }`,
        }),
        transition: 'background 0.2s ease',
      }}
    >
      {/* Header */}
      <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <Box style={{ flex: 1 }}>
          <Box style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT }}>
              👤 {request.employeeName}
            </Text>
            {request.zaloUserId && (
              <ChatButton targetUserId={request.zaloUserId} variant="button" targetName={request.employeeName} />
            )}
          </Box>
          <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED }}>
            🕐 {dateStr} {timeStr} • {request.passengerCount || 1} người
          </Text>
        </Box>
        {!selected && <StatusBadge status={request.status} type="request" size="sm" />}
      </Box>

      {/* Route */}
      <Box style={{ background: COLORS.BG_LIGHT, borderRadius: '8px', padding: '8px 10px', marginBottom: '8px' }}>
        <Box style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
          <Text style={{ color: COLORS.SUCCESS, fontSize: '12px' }}>📍</Text>
          <Text style={{ fontSize: '13px', color: COLORS.TEXT }}>{request.fromLocation}</Text>
        </Box>
        <Box style={{ paddingLeft: '6px', borderLeft: `1px dashed ${COLORS.BORDER}`, marginLeft: '6px', marginBottom: '4px', height: '8px' }} />
        <Box style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Text style={{ color: COLORS.ERROR, fontSize: '12px' }}>📍</Text>
          <Text style={{ fontSize: '13px', color: COLORS.TEXT }}>{request.toLocation}</Text>
        </Box>
      </Box>

      {/* Purpose */}
      <Text style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY, marginBottom: '4px' }}>
        📝 {request.purpose?.length > 60 ? request.purpose.slice(0, 60) + '...' : request.purpose}
      </Text>

      {/* Rejection reason */}
      {request.status === 'rejected' && request.rejectionReason && (
        <Box style={{ background: COLORS.BG_ERROR, borderRadius: '6px', padding: '6px 10px', marginTop: '6px' }}>
          <Text style={{ fontSize: '12px', color: COLORS.ERROR }}>
            ❌ {request.rejectionReason}
          </Text>
        </Box>
      )}

      {/* Actions */}
      {showActions && request.status === 'pending' && (
        <Box style={{ display: 'flex', gap: '8px', marginTop: '8px', justifyContent: 'flex-end' }}>
          {onAssign && (
            <Button
              size="small"
              onClick={(e) => { e.stopPropagation(); onAssign(request); }}
              style={{ background: COLORS.WARNING, color: COLORS.TEXT_WHITE, border: 'none', borderRadius: '6px', fontSize: 12, padding: '4px 12px', height: 30 }}
            >
              🚗 Xếp xe
            </Button>
          )}
          {onReject && (
            <Button
              size="small"
              onClick={(e) => { e.stopPropagation(); onReject(request); }}
              style={{ background: COLORS.ERROR, color: COLORS.TEXT_WHITE, border: 'none', borderRadius: '6px', fontSize: 12, padding: '4px 12px', height: 30 }}
            >
              ✕ Từ chối
            </Button>
          )}
        </Box>
      )}
      {showActions && request.status === 'approved' && onAssign && (
        <Box style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
          <Button
            size="small"
            onClick={(e) => { e.stopPropagation(); onAssign(request); }}
            style={{ background: COLORS.WARNING, color: COLORS.TEXT_WHITE, border: 'none', borderRadius: '6px', fontSize: 12, padding: '4px 12px', height: 30 }}
          >
            🚗 Xếp vào chuyến
          </Button>
        </Box>
      )}
      {showActions && request.status === 'rejected' && onReopen && (
        <Box style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
          <Button
            size="small"
            onClick={(e) => { e.stopPropagation(); onReopen(request); }}
            style={{ background: COLORS.PRIMARY, color: COLORS.TEXT_WHITE, border: 'none', borderRadius: '6px', fontSize: 12, padding: '4px 12px', height: 30 }}
          >
            🔄 Mở lại
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default RequestCard;
