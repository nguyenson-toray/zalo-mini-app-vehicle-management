import { useState } from 'react';
import { Box, Text, useSnackbar } from 'zmp-ui';
import { authorize, getUserInfo, getPhoneNumber, getAccessToken, followOA } from 'zmp-sdk/apis';
import { authService } from '../services/authService';
import { api } from '../services/erpnextApi';
import { removeCache } from '../utils/cache';
import { COLORS } from '../constants/color';

const OA_ID = '540203620506122131';

/**
 * "Đăng ký sử dụng" — chỉ hiện khi user chưa cấp phone.
 * Bên dưới có nút Follow OA (hiện khi chưa follow).
 */
export default function RegisterButton({ onDone }) {
  const { openSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(false);

  const user = authService.getCurrentUser();
  const hasPhone = !!user?.phone;
  const hasOA = !!(user?.idByOa || user?.id_by_oa);

  // Ẩn hoàn toàn nếu đã có phone VÀ đã follow OA
  if (hasPhone && hasOA) return null;

  const handleRegister = async () => {
    if (loading) return;
    setLoading(true);
    const zaloUserId = user?.zaloUserId || authService.getZaloUserId();
    let phone = '';
    let updatedName = '';

    try {
      // 1. Xin quyền tên + ảnh đại diện
      const { userInfo } = await getUserInfo({ autoRequestPermission: true });
      updatedName = userInfo?.name || '';
      const avatar = userInfo?.avatar || '';
      const idByOA = userInfo?.idByOA || '';

      // 2. Xin quyền SĐT
      try {
        await authorize({ scopes: ['scope.userPhonenumber'] });
        const phoneRes = await getPhoneNumber();
        const phoneToken = phoneRes?.token || '';
        if (phoneToken) {
          const accessToken = await getAccessToken();
          const decoded = await api.decodePhoneToken(phoneToken, accessToken, zaloUserId);
          phone = decoded || '';
        }
      } catch (_) { /* user từ chối — vẫn cho dùng app */ }

      // 3. Cập nhật server
      const updates = {};
      if (updatedName) updates.display_name = updatedName;
      if (phone) updates.phone = phone;
      if (avatar) updates.avatar = avatar;
      if (idByOA) updates.id_by_oa = idByOA;
      if (Object.keys(updates).length > 0 && zaloUserId) {
        try {
          await api.updateZaloRoleMap(zaloUserId, updates);
          removeCache(`c_user_${zaloUserId}`);
          removeCache('c_role_map');
        } catch (_) {}
      }

      // 4. Cập nhật local session
      const current = authService.getCurrentUser();
      if (current) {
        if (phone) current.phone = phone;
        if (updatedName) current.name = updatedName;
        if (avatar) current.avatar = avatar;
        if (idByOA) current.idByOa = idByOA;
        localStorage.setItem('vehicle_auth', JSON.stringify(current));
      }

      openSnackbar({
        text: phone ? 'Đăng ký thành công!' : 'Đã cập nhật thông tin!',
        type: 'success',
        duration: 2000,
      });
    } catch (err) {
      console.warn('[RegisterButton] error:', err);
      openSnackbar({ text: 'Đã cập nhật thông tin!', type: 'success', duration: 2000 });
    }
    setLoading(false);
    onDone?.();
  };

  const handleFollowOA = async () => {
    try {
      await followOA({ id: OA_ID });
      // Lấy lại idByOA sau khi follow
      const { userInfo } = await getUserInfo({ autoRequestPermission: false });
      const newIdByOA = userInfo?.idByOA || '';
      if (newIdByOA) {
        const zaloUserId = user?.zaloUserId || authService.getZaloUserId();
        if (zaloUserId) {
          try {
            await api.updateZaloRoleMap(zaloUserId, { id_by_oa: newIdByOA });
            removeCache('c_role_map');
            removeCache('c_dispatcher_id');
          } catch (_) {}
        }
      }
      // Cập nhật local session
      const current = authService.getCurrentUser();
      if (current) {
        current.idByOa = newIdByOA || 'followed';
        localStorage.setItem('vehicle_auth', JSON.stringify(current));
      }
      openSnackbar({ text: 'Đã quan tâm OA!', type: 'success', duration: 2000 });
      onDone?.();
    } catch (err) {
      console.warn('[RegisterButton] followOA error:', err);
    }
  };

  return (
    <Box style={{ marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Đăng ký sử dụng — chỉ hiện khi chưa có phone */}
      {!hasPhone && (
        <Box
          onClick={handleRegister}
          style={{
            background: COLORS.HEADER_GRADIENT,
            borderRadius: 14, padding: '12px 16px',
            display: 'flex', alignItems: 'center', gap: 12,
            cursor: 'pointer', boxShadow: '0 2px 8px rgba(35,130,255,0.25)',
          }}
        >
          <Text style={{ fontSize: 28 }}>📋</Text>
          <Box style={{ flex: 1 }}>
            <Text bold style={{ color: 'white', fontSize: 14 }}>
              Đăng ký sử dụng
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>
              Cấp quyền tên, ảnh đại diện và SĐT để sử dụng đầy đủ tính năng
            </Text>
          </Box>
          {loading && <Text style={{ color: 'white', fontSize: 12 }}>...</Text>}
        </Box>
      )}

      {/* Follow OA — chỉ hiện khi chưa follow */}
      {!hasOA && (
        <Box
          onClick={handleFollowOA}
          style={{
            background: 'white', borderRadius: 14, padding: '12px 16px',
            display: 'flex', alignItems: 'center', gap: 12,
            cursor: 'pointer', border: `1.5px solid ${COLORS.PRIMARY}30`,
          }}
        >
          <Text style={{ fontSize: 28 }}>🔔</Text>
          <Box style={{ flex: 1 }}>
            <Text bold style={{ color: COLORS.TEXT, fontSize: 14 }}>
              Quan tâm OA TIQN
            </Text>
            <Text style={{ color: COLORS.TEXT_MUTED, fontSize: 12 }}>
              Nhận thông báo chuyến xe qua Zalo
            </Text>
          </Box>
        </Box>
      )}
    </Box>
  );
}
