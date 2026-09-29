import { useState, useEffect } from 'react';
import { getUserInfo } from 'zmp-sdk/apis';
import { authService } from '../services/authService';

/**
 * Hook lấy Zalo user ID của user hiện tại.
 * Gọi getUserInfo 1 lần, lưu vào authService.
 * Trả về zaloUserId (string | null).
 */
export default function useZaloId() {
  const user = authService.getCurrentUser();
  const [zaloUserId, setZaloUserId] = useState(user?.zaloUserId || null);

  useEffect(() => {
    if (zaloUserId) return; // already have it
    (async () => {
      try {
        const { userInfo } = await getUserInfo({ autoRequestPermission: false });
        if (userInfo?.id) {
          setZaloUserId(userInfo.id);
          authService.setZaloUserId(userInfo.id);
        }
      } catch (err) {
        console.warn('useZaloId: cannot get Zalo user info', err);
      }
    })();
  }, []);

  return zaloUserId;
}
