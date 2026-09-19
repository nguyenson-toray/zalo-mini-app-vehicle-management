import { api } from '../services/erpnextApi';
import { ERP_URL } from '../services/erpnextConfig';

/**
 * Nén ảnh bằng Canvas API
 * @param {string} filePath - đường dẫn ảnh local
 * @param {object} options - cấu hình nén
 * @returns {Promise<Blob>} - Blob ảnh sau khi nén
 */
export const compressImage = (filePath, options = {}) => {
  const { maxWidth = 1280, quality = 0.7 } = options;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      // Tính toán lại kích thước nếu vượt quá maxWidth
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      // Vẽ ảnh lên canvas
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      // Chuyển canvas thành Blob
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Canvas to Blob failed'));
          }
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => reject(new Error('Failed to load image for compression'));
    
    // Gán src để trigger onload.
    // Với Zalo Mini App, filePaths[0] có thể dùng trực tiếp làm src.
    img.src = filePath;
  });
};

/**
 * Upload ảnh lên ERPNext thông qua API upload_file của Frappe.
 * Lưu ý: Client cần gửi multipart/form-data. Do API client hiện hành (erpnextApi.js) 
 * dùng JSON, ta sử dụng fetch trực tiếp ở đây.
 * 
 * @param {Blob} blob - ảnh cần upload
 * @param {string} filename - tên file (vd: photo.jpg)
 * @returns {Promise<{success: boolean, url?: string, error?: string}>}
 */
export const uploadImageToErpNext = async (blob, filename) => {
  try {
    const { erpHeaders } = await import('../services/erpnextConfig');
    
    // Tạo FormData
    const formData = new FormData();
    formData.append('file', blob, filename);
    formData.append('is_private', 0); // 0 để file có thể truy cập public qua url

    // Lấy headers chuẩn nhưng XÓA 'Content-Type' để fetch tự động set multipart boundary
    const headers = erpHeaders();
    delete headers['Content-Type'];

    const res = await fetch(`${ERP_URL}/api/method/upload_file`, {
      method: 'POST',
      headers: headers,
      body: formData,
    });

    const json = await res.json();
    if (res.ok && json.message && json.message.file_url) {
      return { success: true, url: json.message.file_url };
    }

    return { success: false, error: json.exception || 'Upload failed' };
  } catch (error) {
    console.error('Lỗi khi upload ảnh:', error);
    return { success: false, error: error.message || 'Network error' };
  }
};
