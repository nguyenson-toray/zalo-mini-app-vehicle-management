/**
 * ERPNext shared config — dùng chung cho erpnextApi.js và authService.js
 */
export const ERP_URL    = 'https://erp.tiqn.com.vn:8888';
export const API_KEY    = import.meta.env.VITE_ERP_API_KEY    || '';
export const API_SECRET = import.meta.env.VITE_ERP_API_SECRET || '';
export const BASE_METHOD = `${ERP_URL}/api/method/customize_erpnext.api.vehicle_management`;

export const erpHeaders = () => ({
  'Authorization': `token ${API_KEY}:${API_SECRET}`,
  'Content-Type': 'application/json',
  'Accept': 'application/json',
});
