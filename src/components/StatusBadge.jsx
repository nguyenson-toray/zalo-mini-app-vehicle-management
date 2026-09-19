import { Text } from 'zmp-ui';
import { COLORS } from '../constants/color';
import { REQUEST_STATUS_CONFIG, TRIP_STATUS_CONFIG } from '../constants/tripStatus';
import { VEHICLE_STATUS_CONFIG } from '../constants/vehicles';

const StatusBadge = ({ status, type = 'trip', size = 'md' }) => {
  let cfg;
  if (type === 'request') cfg = REQUEST_STATUS_CONFIG[status];
  else if (type === 'vehicle') cfg = VEHICLE_STATUS_CONFIG[status];
  else cfg = TRIP_STATUS_CONFIG[status];

  if (!cfg) return null;

  const fontSize = size === 'sm' ? '11px' : '12px';
  const padding = size === 'sm' ? '2px 7px' : '3px 10px';

  return (
    <Text
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        background: cfg.bg || `${cfg.color}18`,
        color: cfg.color,
        border: `1px solid ${cfg.color}40`,
        borderRadius: '20px',
        padding,
        fontSize,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {cfg.icon} {cfg.label}
    </Text>
  );
};

export default StatusBadge;
