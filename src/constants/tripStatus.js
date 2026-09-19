import { COLORS } from './color';

// Trip Request statuses
export const REQUEST_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  ASSIGNED: 'assigned',
  CANCELLED: 'cancelled'
};

export const REQUEST_STATUS_CONFIG = {
  pending:   { label: 'Chờ duyệt',   color: COLORS.WARNING,  bg: COLORS.BG_WARNING, icon: '⏳' },
  approved:  { label: 'Đã duyệt',    color: COLORS.PRIMARY,  bg: COLORS.BG_PRIMARY, icon: '✅' },
  rejected:  { label: 'Bị từ chối',   color: COLORS.ERROR,    bg: COLORS.BG_ERROR,   icon: '❌' },
  assigned:  { label: 'Đã xếp xe',   color: COLORS.SUCCESS,  bg: COLORS.BG_SUCCESS, icon: '🚗' },
  cancelled: { label: 'Đã hủy',      color: COLORS.DISABLED, bg: COLORS.BG_MUTED,   icon: '🚫' }
};

// Vehicle Trip statuses
export const TRIP_STATUS = {
  SCHEDULED: 'scheduled',
  CONFIRMED: 'confirmed',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

export const TRIP_STATUS_CONFIG = {
  scheduled:   { label: 'Chờ khởi hành', color: COLORS.PRIMARY,  bg: COLORS.BG_PRIMARY, icon: '📅' },
  confirmed:   { label: 'Chờ khởi hành', color: COLORS.PRIMARY,  bg: COLORS.BG_PRIMARY, icon: '📅' },
  in_progress: { label: 'Đang chạy',     color: COLORS.SUCCESS,  bg: COLORS.BG_SUCCESS, icon: '🚗' },
  completed:   { label: 'Hoàn thành',    color: COLORS.DISABLED, bg: COLORS.BG_MUTED,   icon: '🏁' },
  cancelled:   { label: 'Đã hủy',        color: COLORS.ERROR,    bg: COLORS.BG_ERROR,   icon: '🚫' }
};
