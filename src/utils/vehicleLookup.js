/**
 * Helpers để lookup xe/tài xế.
 * Sau khi server bỏ TIQN Driver, driverId = Zalo user ID.
 * Trip data từ server luôn kèm driverName, vehicleName → display dùng trực tiếp.
 */

export const findVehicle = (vehicles = [], trip = {}) =>
  vehicles.find(v =>
    String(v.id) === String(trip.vehicleId) || v.name === trip.vehicleId
  );

export const findDriver = (drivers = [], trip = {}) =>
  drivers.find(d =>
    String(d.name) === String(trip.driverId) || String(d.id) === String(trip.driverId)
  );

export const getVehicleDisplay = (vehicle, trip = {}) => ({
  name: vehicle?.vehicleName || vehicle?.name || trip.vehicleName || trip.vehicleId || '?',
  plate: vehicle?.licensePlate || vehicle?.plate || '',
});

export const getDriverDisplay = (driver, trip = {}) => ({
  name: driver?.driver_name || driver?.name || trip.driverName || '?',
  phone: driver?.phone || trip.driverPhone || '',
});
