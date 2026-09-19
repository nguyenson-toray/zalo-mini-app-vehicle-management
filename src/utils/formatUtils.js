// Format utility functions

/**
 * Format number with thousand separator
 * @param {number} num
 * @returns {string}
 */
export const formatNumber = (num) => {
  if (num === null || num === undefined) return '0';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

/**
 * Format KM display
 * @param {number} km
 * @returns {string}
 */
export const formatKM = (km) => {
  if (km === null || km === undefined) return '0 km';
  return `${formatNumber(km)} km`;
};

/**
 * Format currency display
 * @param {number} amount
 * @returns {string}
 */
export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined || amount === 0) return '0 VNĐ';
  return `${formatNumber(amount)} VNĐ`;
};

/**
 * Format phone number
 * @param {string} phone
 * @returns {string}
 */
export const formatPhone = (phone) => {
  if (!phone) return '';
  // Format: 0911 111 111
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return cleaned.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3');
  }
  return phone;
};

/**
 * Calculate distance from KM
 * @param {number} kmStart
 * @param {number} kmEnd
 * @returns {number}
 */
export const calculateDistance = (kmStart, kmEnd) => {
  if (!kmStart || !kmEnd) return 0;
  return kmEnd - kmStart;
};
