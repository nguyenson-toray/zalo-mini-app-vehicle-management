import { Box, Text } from 'zmp-ui';
import { COLORS } from '../constants/color';

const illustrations = {
  noTrips: (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
      <circle cx="40" cy="40" r="38" fill="#F4F5F6" stroke="#E0E0E0" strokeWidth="1.5"/>
      <rect x="22" y="32" width="36" height="18" rx="4" fill="#E3F2FD" stroke="#006AF5" strokeWidth="1.2"/>
      <circle cx="30" cy="50" r="4" fill="#006AF5" opacity="0.6"/>
      <circle cx="50" cy="50" r="4" fill="#006AF5" opacity="0.6"/>
      <rect x="28" y="36" width="8" height="5" rx="1.5" fill="#006AF5" opacity="0.3"/>
      <rect x="38" y="36" width="14" height="2" rx="1" fill="#006AF5" opacity="0.2"/>
      <rect x="38" y="40" width="10" height="2" rx="1" fill="#006AF5" opacity="0.15"/>
      <path d="M20 58 Q40 66 60 58" stroke="#E0E0E0" strokeWidth="1" fill="none" strokeDasharray="3 3"/>
    </svg>
  ),
  noRequests: (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
      <circle cx="40" cy="40" r="38" fill="#F4F5F6" stroke="#E0E0E0" strokeWidth="1.5"/>
      <rect x="24" y="20" width="32" height="40" rx="4" fill="white" stroke="#E0E0E0" strokeWidth="1.2"/>
      <rect x="30" y="28" width="20" height="2.5" rx="1" fill="#E0E0E0"/>
      <rect x="30" y="34" width="14" height="2.5" rx="1" fill="#E0E0E0"/>
      <rect x="30" y="40" width="18" height="2.5" rx="1" fill="#E0E0E0"/>
      <circle cx="52" cy="52" r="10" fill="#FFF8E1" stroke="#FFA000" strokeWidth="1.2"/>
      <text x="52" y="56" textAnchor="middle" fontSize="12" fill="#FFA000">?</text>
    </svg>
  ),
  noHistory: (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
      <circle cx="40" cy="40" r="38" fill="#F4F5F6" stroke="#E0E0E0" strokeWidth="1.5"/>
      <circle cx="40" cy="38" r="16" fill="white" stroke="#E0E0E0" strokeWidth="1.2"/>
      <line x1="40" y1="38" x2="40" y2="28" stroke="#006AF5" strokeWidth="2" strokeLinecap="round"/>
      <line x1="40" y1="38" x2="48" y2="38" stroke="#006AF5" strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
      <circle cx="40" cy="38" r="2" fill="#006AF5"/>
      <rect x="30" y="58" width="20" height="2" rx="1" fill="#E0E0E0"/>
      <rect x="34" y="62" width="12" height="2" rx="1" fill="#E0E0E0" opacity="0.6"/>
    </svg>
  ),
  noReport: (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
      <circle cx="40" cy="40" r="38" fill="#F4F5F6" stroke="#E0E0E0" strokeWidth="1.5"/>
      <rect x="22" y="24" width="36" height="32" rx="4" fill="white" stroke="#E0E0E0" strokeWidth="1.2"/>
      <rect x="28" y="44" width="6" height="8" rx="1" fill="#006AF5" opacity="0.3"/>
      <rect x="37" y="38" width="6" height="14" rx="1" fill="#006AF5" opacity="0.5"/>
      <rect x="46" y="32" width="6" height="20" rx="1" fill="#006AF5" opacity="0.7"/>
    </svg>
  ),
};

export default function EmptyState({ type = 'noTrips', title, subtitle }) {
  const defaults = {
    noTrips: { title: 'Không có chuyến nào', subtitle: 'Chuyến xe sẽ hiển thị tại đây' },
    noRequests: { title: 'Không có yêu cầu nào', subtitle: 'Yêu cầu mới sẽ hiển thị tại đây' },
    noHistory: { title: 'Chưa có lịch sử', subtitle: 'Lịch sử chuyến xe sẽ hiển thị tại đây' },
    noReport: { title: 'Chưa có dữ liệu', subtitle: 'Chọn bộ lọc và xem báo cáo' },
  };
  const d = defaults[type] || defaults.noTrips;

  return (
    <Box style={{
      textAlign: 'center', padding: '36px 20px',
      background: 'white', borderRadius: 14,
      boxShadow: COLORS.SHADOW_CARD,
    }}>
      <Box style={{ marginBottom: 12 }}>
        {illustrations[type] || illustrations.noTrips}
      </Box>
      <Text bold style={{ color: COLORS.TEXT_SECONDARY, fontSize: 15, marginBottom: 4 }}>
        {title || d.title}
      </Text>
      <Text style={{ color: COLORS.TEXT_MUTED, fontSize: 13 }}>
        {subtitle || d.subtitle}
      </Text>
    </Box>
  );
}
