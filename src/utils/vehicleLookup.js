/**
 * Helpers để lookup xe/tài xế từ cả 2 nguồn:
 * - Local constants: VEHICLES/DRIVERS dùng integer id
 * - ERPNext: vehicleId/driverId là docname string, kèm vehicleName/driverName
 */

export const findVehicle = (vehicles = [], trip = {}) =>
  vehicles.find(v =>
    String(v.id) === String(trip.vehicleId) || v.name === trip.vehicleId
  );

export const findDriver = (drivers = [], trip = {}) =>
  drivers.find(d =>
    String(d.id) === String(trip.driverId) || d.name === trip.driverId
  );

export const getVehicleDisplay = (vehicle, trip = {}) => ({
  name: vehicle?.vehicleName || vehicle?.name || trip.vehicleName || trip.vehicleId || '?',
  plate: vehicle?.licensePlate || vehicle?.plate || '',
});

export const getDriverDisplay = (driver, trip = {}) => ({
  name: driver?.driver_name || driver?.name || trip.driverName || trip.driverId || '?',
  phone: driver?.phone || '',
});
