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
 * Dùng sync_zalo_profile để gửi phone_token (1 call thay vì 2).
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
    const zaloUserId = user?.zaloUserId;

    try {
      // 1. Xin quyền tên + ảnh đại diện
      const { userInfo } = await getUserInfo({ autoRequestPermission: true });
      const idByOA = userInfo?.idByOA || '';

      // 2. Xin quyền SĐT → lấy phone_token
      let phoneToken = null;
      try {
        await authorize({ scopes: ['scope.userPhonenumber'] });
        const phoneRes = await getPhoneNumber();
        phoneToken = phoneRes?.token || null;
      } catch (_) { /* user từ chối — vẫn cho dùng app */ }

      // 3. Gọi sync_zalo_profile với phone_token (nếu có)
      //    Server decode SĐT + khớp nhân viên + trả me object đầy đủ
      const tokenRes = await getAccessToken({});
      const accessToken = tokenRes?.accessToken || tokenRes;
      const me = await api.syncZaloProfile(accessToken, zaloUserId, phoneToken);

      // 4. Cập nhật id_by_oa (server chưa xử lý qua sync_zalo_profile)
      if (idByOA && zaloUserId) {
        try {
          await api.updateZaloRoleMap(zaloUserId, { id_by_oa: idByOA });
          removeCache('c_role_map');
          removeCache('c_dispatcher_id');
        } catch (_) {}
      }

      // 5. Cập nhật local session từ me
      if (me && !me._error && !me.blocked) {
        const current = authService.getCurrentUser();
        if (current) {
          if (me.phone) current.phone = me.phone;
          if (me.employee) current.employee = me.employee;
          if (me.employee_name || me.employeeName) current.employeeName = me.employee_name || me.employeeName;
          if (me.employee_status || me.employeeStatus) current.employeeStatus = me.employee_status || me.employeeStatus;
          // employeeId dùng mã NV mới
          if (me.employee) current.employeeId = me.employee;
          if (me.display_name || me.displayName) current.name = me.display_name || me.displayName || current.name;
          if (me.zalo_avatar || me.zaloAvatar) current.avatar = me.zalo_avatar || me.zaloAvatar;
          if (me.allow_unmatched_requests !== undefined) current.allowUnmatchedRequests = me.allow_unmatched_requests;
          else if (me.allowUnmatchedRequests !== undefined) current.allowUnmatchedRequests = me.allowUnmatchedRequests;
          if (idByOA) current.idByOa = idByOA;
          localStorage.setItem('vehicle_mgmt_auth', JSON.stringify(current));
        }
      }

      removeCache(`c_user_${zaloUserId}`);

      openSnackbar({
        text: phoneToken ? 'Đăng ký thành công!' : 'Đã cập nhật thông tin!',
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
        const zaloUserId = user?.zaloUserId;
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
        localStorage.setItem('vehicle_mgmt_auth', JSON.stringify(current));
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
