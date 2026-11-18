import { useState, useEffect } from 'react';
import { Box, Button, Page, Spinner, Text, useNavigate } from 'zmp-ui';
import { getUserInfo, getAccessToken } from 'zmp-sdk/apis';
import { authService } from '../services/authService';
import { api } from '../services/erpnextApi';
import { removeCache } from '../utils/cache';
import { COLORS } from '../constants/color';

// ─── CONFIG ───────────────────────────────────────────────────────────────────

let appVersion = 'v1.1.0';
let appName = 'QUẢN LÝ XE - TIQN';

// TẠM TẮT sync_zalo_profile khi dev (rate limit 60/giờ/IP).
// BẬT lại = true khi deploy production.
const USE_SYNC_PROFILE = false;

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
  const [countdown, setCountdown] = useState(0);  // đếm ngược rate limit (giây)
  const [showWaiting, setShowWaiting] = useState(false);  // null response = disabled
  const [showBlocked, setShowBlocked] = useState(false);  // blocked === true = NV đã nghỉ
  const [blockedInfo, setBlockedInfo] = useState({ zId: '', message: '' });

  useEffect(() => {
    autoDetect();
  }, []);

  // Đếm ngược rate limit
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const autoDetect = async () => {
    setStatus('loading');
    setShowWaiting(false);
    setShowBlocked(false);
    try {
      // 1. Lấy Zalo user ID — KHÔNG xin quyền (autoRequestPermission: false)
      let zId = null;
      let zIdByOA = null;
      let zAvatar = '';
      try {
        const { userInfo } = await withTimeout(getUserInfo({ autoRequestPermission: false }), 8000);
        zId = userInfo?.id;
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

      // 2. Lấy user data từ server
      removeCache(`c_user_${zId}`);
      let me = null;

      if (USE_SYNC_PROFILE) {
        // sync_zalo_profile — MỘT lần khi mở app (rate limit 30/giờ/zalo_user_id)
        let accessToken = null;
        try {
          const tokenRes = await withTimeout(getAccessToken({}), 5000);
          accessToken = tokenRes?.accessToken || tokenRes;
        } catch (err) {
          console.warn('[Login] getAccessToken failed:', err);
        }

        if (accessToken) {
          try {
            me = await withTimeout(api.syncZaloProfile(accessToken, zId), 10000);
          } catch (err) {
            console.warn('[Login] syncZaloProfile failed:', err?.message || err);
          }
        }

        // Lỗi (429, network) → fallback sang getUserByZaloId
        if (me?._error) {
          const syncError = me;
          console.warn('[Login] syncZaloProfile error, fallback:', syncError.error);
          me = null;
          try { me = await withTimeout(api.getUserByZaloId(zId)); } catch (_) {}
          if (!me) {
            if (syncError.rateLimited) {
              setCountdown(syncError.retryAfter || 60);
              setErrorMsg('Quá nhiều yêu cầu');
            } else {
              setErrorMsg(syncError.error || 'Không kết nối được server');
            }
            setStatus('error');
            return;
          }
        }
      } else {
        // Flow cũ: getUserByZaloId (không rate limit)
        // Người mới → tự tạo Role Map
        try {
          me = await withTimeout(api.getUserByZaloId(zId));
        } catch (err) {
          console.warn('[Login] getUserByZaloId failed:', err?.message || err);
        }
        if (!me) {
          try { await withTimeout(api.createZaloRoleMap(zId, '')); } catch (_) {}
          if (zIdByOA) {
            try { await withTimeout(api.updateZaloRoleMap(zId, { id_by_oa: zIdByOA })); } catch (_) {}
          }
          removeCache(`c_user_${zId}`);
          try { me = await withTimeout(api.getUserByZaloId(zId)); } catch (_) {}
        }
      }

      // 4. Xử lý response
      //    null → disabled (chưa được cấp quyền)
      if (!me) {
        setBlockedInfo({ zId, message: '' });
        setShowWaiting(true);
        setStatus('done');
        return;
      }

      //    blocked === true → NV đã nghỉ
      if (me.blocked === true) {
        setBlockedInfo({ zId, message: me.message || 'Tài khoản không còn hiệu lực.' });
        setShowBlocked(true);
        setStatus('done');
        return;
      }

      // 5. Login thành công — tạo session
      const role = me.role || 'requester';

      // Cập nhật id_by_oa nếu có (server chưa xử lý field này qua sync_zalo_profile)
      if (zIdByOA && (me.idByOa || me.id_by_oa) !== zIdByOA) {
        try {
          await withTimeout(api.updateZaloRoleMap(zId, { id_by_oa: zIdByOA }));
          removeCache('c_role_map'); removeCache('c_dispatcher_id'); removeCache(`c_user_${zId}`);
        } catch (_) {}
      }

      const chatId = zIdByOA || me.idByOa || me.id_by_oa || '';
      const loginData = {
        ...me, role,
        display_name: me.displayName || me.display_name || '',
        phone: me.phone || '',
        id_by_oa: chatId,
        avatar: me.zaloAvatar || me.zalo_avatar || zAvatar || '',
      };
      const result = authService.loginFromZaloRoleMap(loginData, zId);
      if (!result.success) return;

      authService.setZaloUserId(zId);

      // 6. Vào dashboard theo role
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
            <Text style={{ fontSize: 48, marginBottom: 16 }}>{countdown > 0 ? '⏳' : '⚠️'}</Text>
            <Text style={{ fontSize: 14, color: COLORS.TEXT_SECONDARY, marginBottom: countdown > 0 ? 8 : 24 }}>
              {errorMsg}
            </Text>
            {countdown > 0 && (
              <Text style={{ fontSize: 24, fontWeight: 700, color: COLORS.TEXT, marginBottom: 24 }}>
                {Math.floor(countdown / 60).toString().padStart(2, '0')}:{(countdown % 60).toString().padStart(2, '0')}
              </Text>
            )}
            <Button
              onClick={() => { setCountdown(0); autoDetect(); }}
              disabled={countdown > 0}
              style={{
                background: countdown > 0 ? COLORS.BORDER : COLORS.PRIMARY,
                color: 'white', border: 'none',
                borderRadius: 14, fontSize: 15, fontWeight: 700, width: '100%', height: 48,
              }}
            >
              {countdown > 0 ? 'Vui lòng chờ...' : 'Thử lại'}
            </Button>
          </Box>
          <VersionFooter />
        </Box>
      </Page>
    );
  }

  // ── Blocked: NV đã nghỉ (blocked === true) ──
  if (showBlocked) {
    return (
      <Page style={{ background: COLORS.BG_PAGE }}>
        <Box style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
          <HeroBrand />
          <Box style={{ textAlign: 'center', padding: '20px 16px' }}>
            <Text style={{ fontSize: 48, marginBottom: 16 }}>🚫</Text>
            <Text bold style={{ fontSize: 16, color: COLORS.TEXT, marginBottom: 8 }}>
              Tài khoản không còn hiệu lực
            </Text>
            <Text style={{ fontSize: 14, color: COLORS.TEXT_SECONDARY, marginBottom: 16, lineHeight: 1.5 }}>
              {blockedInfo.message}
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
              Thử lại
            </Button>
          </Box>
          <VersionFooter />
        </Box>
      </Page>
    );
  }

  // ── Disabled (null = chưa được cấp quyền) ──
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
