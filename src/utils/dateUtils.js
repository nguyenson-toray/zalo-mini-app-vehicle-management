// Date utility functions

/**
 * Format date to DD/MM/YYYY
 * @param {Date|string} date
 * @returns {string}
 */
export const formatDate = (date) => {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

/**
 * Format time to HH:MM
 * @param {Date|string} date
 * @returns {string}
 */
export const formatTime = (date) => {
  const d = new Date(date);
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

/**
 * Format datetime to DD/MM/YYYY HH:MM
 * @param {Date|string} date
 * @returns {string}
 */
export const formatDateTime = (date) => {
  return `${formatDate(date)} ${formatTime(date)}`;
};

/**
 * Check if date is today
 * @param {Date|string} date
 * @returns {boolean}
 */
export const isToday = (date) => {
  const d = new Date(date);
  const today = new Date();
  return d.getDate() === today.getDate() &&
         d.getMonth() === today.getMonth() &&
         d.getFullYear() === today.getFullYear();
};

/**
 * Get current date time
 * @returns {Date}
 */
export const getCurrentDateTime = () => {
  return new Date();
};

/**
 * Get date string in YYYY-MM-DD format
 * @param {Date|string} date
 * @returns {string}
 */
export const getDateString = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Get time string in HH:MM format
 * @param {Date|string} date
 * @returns {string}
 */
export const getTimeString = (date) => {
  const d = new Date(date);
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

/**
 * Get today's date string in YYYY-MM-DD format
 * @returns {string}
 */
export const getTodayString = () => {
  return getDateString(new Date());
};
