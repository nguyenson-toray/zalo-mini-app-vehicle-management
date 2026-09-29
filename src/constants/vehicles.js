import { COLORS } from './color';

export const VEHICLES = [
  { id: 1, name: 'Bus 1', plate: '76H 052.14', status: 'available', image: '/vehicles/bus1.jpg' },
  { id: 2, name: 'Bus 2', plate: '76H 052.16', status: 'available', image: '/vehicles/bus2.jpg' },
  { id: 3, name: 'Kia', plate: '76H 058.34', status: 'available', image: '/vehicles/kia.jpg' },
];

// DRIVERS constant removed — tài xế giờ là tài khoản Zalo, lấy từ get_drivers() API.
// Giữ mảng rỗng để tránh lỗi ở các chỗ import cũ.
export const DRIVERS = [];

export const VEHICLE_STATUS = {
  AVAILABLE: 'available',
  IN_TRIP: 'in_trip',
  NOT_AVAILABLE: 'not_available',
};

export const VEHICLE_STATUS_CONFIG = {
  available: { label: 'Đang đỗ', color: COLORS.TEXT_MUTED, icon: '⚫' },
  in_trip: { label: 'Đang chạy', color: COLORS.SUCCESS, icon: '🟢' },
  not_available: { label: 'Không sẵn sàng', color: COLORS.ERROR, icon: '🔴' },
};
