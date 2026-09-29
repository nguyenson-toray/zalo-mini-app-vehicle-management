import { useState, useEffect } from 'react';
import { Box, Button, Page, Spinner, Text, useNavigate } from 'zmp-ui';
import { getUserInfo } from 'zmp-sdk/apis';
import { authService } from '../services/authService';
import { api } from '../services/erpnextApi';
import { removeCache } from '../utils/cache';
import { COLORS } from '../constants/color';

// ─── CONFIG ───────────────────────────────────────────────────────────────────

let appVersion = 'v1.0.1';
let appName = 'QUẢN LÝ XE - TIQN';

const rolePath = (role) =>
  role === 'requester' ? '/requester' : role === 'driver' ? '/driver' : '/dispatcher';

const withTimeout = (promise, ms = 5000) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

// ─── SHARED COMPONENTS ────────────────────────────────────────────────────────

function HeroBrand() {
  return (
    <Box style={{ textAlign: 'center', marginBottom: 28, paddingTop: 50 }}>
      <Box style={{
        width: '55%', height: 60, borderRadius: 20, border: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        margin: '0 auto 20px',
        boxShadow: '0 12px 20px rgba(35, 130, 255, 0.35)',
        overflow: 'hidden',
      }}>
        <img
          src="/logo.png"
          style={{ width: '80%', objectFit: 'contain' }}
          onError={e => { e.target.textContent = '🚗'; e.target.style.fontSize = '48px'; e.target.style.display = 'flex'; }}
        />
      </Box>
      <Text bold style={{ fontSize: 28, color: COLORS.TEXT, lineHeight: 1.2, marginBottom: 6 }}>
        {appName}
      </Text>
      <Text style={{ fontSize: 14, color: COLORS.TEXT_MUTED }}>
        Toray International VN • CN Quảng Ngãi
      </Text>
    </Box>
  );
}

function VersionFooter() {
  return (
    <Box style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '12px 16px' }}>
      <Text style={{ textAlign: 'center', color: COLORS.BORDER, fontSize: 11 }}>
        v{appVersion} • Phát triển bởi nhóm IT
      </Text>
    </Box>
  );
}

// ─── MAIN PAGE ───────────────────────────────────────────────────────────────

export default function HomePage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading'); // loading | error
  const [errorMsg, setErrorMsg] = useState('');
  const [showWaiting, setShowWaiting] = useState(false);
  const [blockedInfo, setBlockedInfo] = useState({ zId: '' });

  useEffect(() => {
    autoDetect();
  }, []);

  const autoDetect = async () => {
    setStatus('loading');
    setShowWaiting(false);
    try {
      // 1. Lấy Zalo user ID — KHÔNG xin quyền (autoRequestPermission: false)
      //    Tuân thủ chính sách Zalo: không hiện consent khi vừa vào app
      let zId = null;
      let zName = '';
      let zIdByOA = null;
      let zAvatar = '';
      try {
        const { userInfo } = await withTimeout(getUserInfo({ autoRequestPermission: false }), 8000);
        zId = userInfo?.id;
        zName = userInfo?.name || '';
        zIdByOA = userInfo?.idByOA || null;
        zAvatar = userInfo?.avatar || '';
      } catch (err) {
        console.warn('[Login] getUserInfo failed:', err);
        setErrorMsg('Không lấy được thông tin Zalo. Vui lòng mở app trong Zalo.');
        setStatus('error');
        return;
      }

      if (!zId) {
        setErrorMsg('Không lấy được Zalo ID. Vui lòng mở app trong Zalo.');
        setStatus('error');
        return;
      }

      // 2. Check TIQN Zalo Role Map trên server
      removeCache(`c_user_${zId}`);
      let roleData = null;
      try {
        roleData = await withTimeout(api.getUserByZaloId(zId));
      } catch (err) {
        console.warn('[Login] getUserByZaloId failed:', err?.message || err);
      }

      // 3. null = người mới hoặc bị chặn (disabled=true)
      if (!roleData) {
        // Tạo record mới (nếu chưa có) → mặc định role = requester
        try { await withTimeout(api.createZaloRoleMap(zId, zName)); } catch (_) { /* có thể đã tồn tại */ }
        // Cập nhật id_by_oa nếu có
        if (zIdByOA) {
          try { await withTimeout(api.updateZaloRoleMap(zId, { id_by_oa: zIdByOA })); } catch (_) { }
        }
        // Thử lấy lại — nếu vẫn null → bị chặn (disabled)
        removeCache(`c_user_${zId}`);
        let retryData = null;
        try { retryData = await withTimeout(api.getUserByZaloId(zId)); } catch (_) {}
        if (!retryData) {
          setBlockedInfo({ zId });
          setShowWaiting(true);
          setStatus('done');
          return;
        }
        roleData = retryData;
      }

      // 4. Login — KHÔNG xin phone/quyền gì ở đây
      //    Phone sẽ được xin khi user bấm "Đăng ký sử dụng" trên dashboard
      const role = roleData?.role || 'requester';

      // Cập nhật id_by_oa nếu có (chỉ cần gọi 1 lần, không cần authorize)
      if (zIdByOA && (roleData?.idByOa || roleData?.id_by_oa) !== zIdByOA) {
        try {
          await withTimeout(api.updateZaloRoleMap(zId, { id_by_oa: zIdByOA }));
          removeCache('c_role_map'); removeCache('c_dispatcher_id'); removeCache(`c_user_${zId}`);
        } catch (_) {}
      }

      // 5. Tạo session
      const chatId = zIdByOA || roleData?.idByOa || roleData?.id_by_oa || '';
      const loginData = { ...roleData, role, display_name: roleData.displayName || roleData.display_name || zName, phone: roleData?.phone || '', id_by_oa: chatId, avatar: zAvatar };
      const result = authService.loginFromZaloRoleMap(loginData, zId);
      if (!result.success) return;

      authService.setZaloUserId(zId);

      // 6. Vào dashboard theo role — không chặn bằng followOA
      navigate(rolePath(result.user.role));
    } catch (err) {
      console.error('[Login] FATAL:', err);
      setErrorMsg(`Đăng nhập thất bại: ${err?.message || err}`);
      setStatus('error');
    }
  };

  // ── Loading ──
  if (status === 'loading') {
    return (
      <Page style={{ background: COLORS.BG_PAGE }}>
        <Box style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
          <HeroBrand />
          <Box style={{ textAlign: 'center', padding: '40px 0' }}>
            <Spinner />
            <Text style={{ marginTop: 16, fontSize: 14, color: COLORS.TEXT_MUTED }}>
              Đang kiểm tra tài khoản...
            </Text>
          </Box>
          <VersionFooter />
        </Box>
      </Page>
    );
  }

  // ── Error ──
  if (status === 'error') {
    return (
      <Page style={{ background: COLORS.BG_PAGE }}>
        <Box style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
          <HeroBrand />
          <Box style={{ textAlign: 'center', padding: '20px 16px' }}>
            <Text style={{ fontSize: 48, marginBottom: 16 }}>⚠️</Text>
            <Text style={{ fontSize: 14, color: COLORS.TEXT_SECONDARY, marginBottom: 24 }}>
              {errorMsg}
            </Text>
            <Button
              onClick={autoDetect}
              style={{
                background: COLORS.PRIMARY, color: 'white', border: 'none',
                borderRadius: 14, fontSize: 15, fontWeight: 700, width: '100%', height: 48,
              }}
            >
              Thử lại
            </Button>
          </Box>
          <VersionFooter />
        </Box>
      </Page>
    );
  }

  // ── Blocked (disabled) ──
  if (showWaiting) {
    return (
      <Page style={{ background: COLORS.BG_PAGE }}>
        <Box style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
          <HeroBrand />
          <Box style={{ textAlign: 'center', padding: '20px 16px' }}>
            <Text style={{ fontSize: 48, marginBottom: 16 }}>🚫</Text>
            <Text bold style={{ fontSize: 16, color: COLORS.TEXT, marginBottom: 8 }}>
              Tài khoản bị hạn chế
            </Text>
            <Text style={{ fontSize: 14, color: COLORS.TEXT_SECONDARY, marginBottom: 16, lineHeight: 1.5 }}>
              Tài khoản Zalo của bạn hiện không có quyền sử dụng ứng dụng. Vui lòng liên hệ quản trị viên nếu bạn cần được cấp quyền truy cập.
            </Text>
            {blockedInfo.zId && (
              <Box style={{
                background: COLORS.BG_LIGHT, borderRadius: 12, padding: '10px 14px',
                marginBottom: 20, textAlign: 'left',
              }}>
                <Text style={{ fontSize: 13, color: COLORS.TEXT_MUTED }}>
                  🆔 {blockedInfo.zId}
                </Text>
              </Box>
            )}
            <Button
              onClick={autoDetect}
              style={{
                background: COLORS.PRIMARY, color: 'white', border: 'none',
                borderRadius: 14, fontSize: 15, fontWeight: 700, width: '100%', height: 48,
              }}
            >
              Kiểm tra lại
            </Button>
          </Box>
          <VersionFooter />
        </Box>
      </Page>
    );
  }

  // ── Done (fallback) ──
  return (
    <Page style={{ background: COLORS.BG_PAGE }}>
      <Box style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <HeroBrand />
        <VersionFooter />
      </Box>
    </Page>
  );
}
