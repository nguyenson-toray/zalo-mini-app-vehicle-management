import { COLORS } from './color';

export const VEHICLES = [
  { id: 1, name: 'Bus 1', plate: '76H 052.14', status: 'available', defaultDriverId: 1, image: '/vehicles/bus1.jpg' },
  { id: 2, name: 'Bus 2', plate: '76H 052.16', status: 'available', defaultDriverId: 2, image: '/vehicles/bus2.jpg' },
  { id: 3, name: 'Kia', plate: '76H 058.34', status: 'available', defaultDriverId: 3, image: '/vehicles/kia.jpg' },
];

export const DRIVERS = [
  { id: 1, name: 'Mr. Lương', phone: '0911111111', vehicleId: 1 },
  { id: 2, name: 'Mr. Long', phone: '0922222222', vehicleId: 2 },
  { id: 3, name: 'Mr. Duy', phone: '0933333333', vehicleId: 3 }
];

export const VEHICLE_STATUS = {
  AVAILABLE: 'available',
  IN_TRIP: 'in_trip',
  MAINTENANCE: 'maintenance',
  BROKEN: 'broken'
};

export const VEHICLE_STATUS_CONFIG = {
  available: { label: 'Đang đỗ', color: COLORS.TEXT_MUTED, icon: '⚫' },
  in_trip: { label: 'Đang chạy', color: COLORS.SUCCESS, icon: '🟢' },
  maintenance: { label: 'Bảo trì', color: COLORS.WARNING, icon: '🟡' },
  broken: { label: 'Hỏng hóc', color: COLORS.ERROR, icon: '🔴' }
};
