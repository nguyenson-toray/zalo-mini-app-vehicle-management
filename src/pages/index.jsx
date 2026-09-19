import { useState, useEffect } from 'react';
import { Box, Button, Header, Input, Page, Spinner, Text, useNavigate } from 'zmp-ui';
import { authService } from '../services/authService';
import { COLORS } from '../constants/color';

// ─── CONFIG ───────────────────────────────────────────────────────────────────

let appVersion = 'v1.0.0';
let appName = 'QUẢN LÝ XE - TIQN';


const ROLES = [
  {
    key: 'requester',
    label: 'Nhân viên',
    desc: 'Gửi yêu cầu xe công tác',
    icon: '👤',
    color: '#4F46E5',
    bg: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
    cardBg: 'linear-gradient(135deg, #EEF2FF, #E0E7FF)',
  },
  {
    key: 'dispatcher',
    label: 'Quản lý / Điều hành',
    desc: 'Duyệt yêu cầu, xếp xe, báo cáo',
    icon: '📋',
    color: '#0284C7',
    bg: 'linear-gradient(135deg, #0284C7, #0EA5E9)',
    cardBg: 'linear-gradient(135deg, #E0F2FE, #BAE6FD)',
  },
  {
    key: 'driver',
    label: 'Tài xế',
    desc: 'Xem & cập nhật thông tin chuyến xe',
    icon: '🚗',
    color: '#059669',
    bg: 'linear-gradient(135deg, #059669, #10B981)',
    cardBg: 'linear-gradient(135deg, #ECFDF5, #D1FAE5)',
  },
];

const ROLE_MAP = Object.fromEntries(ROLES.map(r => [r.key, r]));

// ─── SHARED COMPONENTS ────────────────────────────────────────────────────────

const Screen = ({ children, onBack, title = '' }) => (
  <Page style={{ background: COLORS.BG_PAGE }}>
    {onBack && (
      <>
        <div style={{
          '--zaui-light-header-background-color': 'white',
          '--zaui-light-header-color': COLORS.TEXT,
          '--zaui-light-header-divider': COLORS.BG_PAGE,
        }}>
          <Header title={title} showBackIcon onBackClick={onBack} />
        </div>
        <div style={{ height: 'calc(var(--zaui-safe-area-inset-top, 0px) + 44px)', flexShrink: 0 }} />
      </>
    )}
    <Box style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
      {children}
    </Box>
  </Page>
);

function HeroBrand() {
  return (
    <Box style={{
      textAlign: 'center', marginBottom: 28,
      paddingTop: 50,
    }}>
      <Box style={{
        width: '55%', height: 60, borderRadius: 20,
        border: 0,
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

// ─── RESUME SCREEN ───────────────────────────────────────────────────────────

function ResumeScreen({ user, onEnter, onSwitch }) {
  const role = ROLE_MAP[user.role];

  return (
    <Screen>
      <HeroBrand />
      <Box style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
        <Box style={{
          width: 88, height: 88, borderRadius: '50%',
          background: role?.bg || COLORS.BG_PRIMARY,
          border: `3px solid ${role?.color || COLORS.PRIMARY}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 40, marginBottom: 16,
          boxShadow: `0 8px 24px ${role?.color || COLORS.PRIMARY}20`,
        }}>
          {role?.icon}
        </Box> <Text bold style={{ fontSize: 24, color: COLORS.TEXT, marginBottom: 4 }}>{user.name}</Text>
        <Box style={{
          background: `${role?.color || COLORS.PRIMARY}15`, borderRadius: 20,
          padding: '4px 14px', marginBottom: 36,
        }}>
          <Text style={{ fontSize: 12, color: role?.color || COLORS.PRIMARY, fontWeight: 600 }}>{role?.label}</Text>
        </Box>

        <Box style={{ width: '100%' }}>
          <Button
            onClick={onEnter}
            style={{
              width: '100%', height: 50,
              background: role?.color || COLORS.PRIMARY,
              color: 'white', border: 'none', borderRadius: 14, fontSize: 16, fontWeight: 700,
              boxShadow: `0 4px 16px ${role?.color || COLORS.PRIMARY}40`,
            }}
          >
            {role?.icon} Vào ứng dụng
          </Button>
          <Box style={{ marginTop: 12 }}>
            <Button
              onClick={onSwitch}
              style={{
                width: '100%', height: 42,
                background: 'transparent', color: COLORS.TEXT_SECONDARY,
                border: `1px solid ${COLORS.BORDER}`, borderRadius: 14, fontSize: 13,
              }}
            >
              🔄 Đổi tài khoản
            </Button>
          </Box>
        </Box>
      </Box>
      <VersionFooter />
    </Screen>
  );
}

// ─── ROLE SELECTION ──────────────────────────────────────────────────────────

function RoleScreen({ onSelect }) {
  return (
    <Screen>
      <HeroBrand />

      {/* Role cards */}
      <Text bold style={{ fontSize: 16, color: COLORS.TEXT, marginBottom: 16 }}>
        Chọn vai trò của bạn
      </Text>

      {ROLES.map((r) => (
        <Box
          key={r.key}
          onClick={() => onSelect(r.key)}
          style={{
            background: r.bg, borderRadius: 20, padding: '20px 22px', marginBottom: 14,
            cursor: 'pointer', boxShadow: `0 6px 20px ${r.color}30`,
            display: 'flex', alignItems: 'center', gap: 16,
            transition: 'transform 0.15s ease',
          }}
        >
          <Box style={{
            width: 60, height: 60, borderRadius: 16,
            background: 'rgba(255,255,255,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 30, flexShrink: 0,
          }}>
            {r.icon}
          </Box>
          <Box style={{ flex: 1 }}>
            <Text bold style={{ fontSize: 18, color: 'white', marginBottom: 4 }}>{r.label}</Text>
            <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>{r.desc}</Text>
          </Box>
          <Box style={{
            width: 36, height: 36, borderRadius: '50%',
            background: 'rgba(255,255,255,0.25)', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <Text style={{ color: 'white', fontSize: 20, fontWeight: 700 }}>›</Text>
          </Box>
        </Box>
      ))}

      <VersionFooter />
    </Screen>
  );
}

// ─── DRIVER LOGIN ────────────────────────────────────────────────────────────

function DriverLoginScreen({ onBack, onSuccess }) {
  const [step, setStep] = useState('select');
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    authService.getDriverList().then(list => {
      setDrivers(list);
      setLoading(false);
    });
  }, []);

  const handleLogin = async () => {
    if (!password.trim()) { setError('Vui lòng nhập mật khẩu'); return; }
    setSubmitting(true); setError('');
    const result = await authService.loginAsDriver(selected.name, password);
    setSubmitting(false);
    if (result.success) onSuccess(result.user);
    else setError(result.error);
  };

  return (
    <Screen onBack={onBack} title="Đăng nhập tài xế">
      {step === 'select' ? (
        <>
          <Text style={{ fontSize: 13, color: COLORS.TEXT_MUTED, marginBottom: 20 }}>Chọn tên của bạn</Text>
          {loading ? (
            <Box style={{ textAlign: 'center', padding: 40 }}><Spinner /></Box>
          ) : drivers.length === 0 ? (
            <Box style={{ background: COLORS.BG_WARNING, borderRadius: 14, padding: 20, textAlign: 'center' }}>
              <Text style={{ fontSize: 13, color: COLORS.WARNING }}>Không kết nối được ERPNext</Text>
              <Text style={{ fontSize: 11, color: COLORS.TEXT_MUTED, marginTop: 4 }}>Kiểm tra mạng và thử lại</Text>
            </Box>
          ) : (
            drivers.map(d => (
              <Box
                key={d.name}
                onClick={() => { setSelected(d); setPassword(''); setError(''); setStep('password'); }}
                style={{
                  background: 'white', borderRadius: 14, padding: '14px 16px',
                  marginBottom: 10, cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  display: 'flex', alignItems: 'center', gap: 14,
                }}
              >
                <Box style={{
                  width: 46, height: 46, borderRadius: 12, background: COLORS.BG_SUCCESS,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
                }}>🚗</Box>
                <Box style={{ flex: 1 }}>
                  <Text bold style={{ fontSize: 14, color: COLORS.TEXT }}>{d.driver_name}</Text>
                  <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED }}>{d.assigned_vehicle_name || d.assigned_vehicle || ''}</Text>
                </Box>
                <Text style={{ color: COLORS.BORDER, fontSize: 20 }}>›</Text>
              </Box>
            ))
          )}
        </>
      ) : (
        <>
          <Box style={{
            background: COLORS.BG_SUCCESS, borderRadius: 14, padding: '12px 16px',
            marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <Text style={{ fontSize: 26 }}>🚗</Text>
            <Box style={{ flex: 1 }}>
              <Text bold style={{ fontSize: 15, color: COLORS.TEXT }}>{selected?.driver_name}</Text>
              <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED }}>{selected?.assigned_vehicle_name || ''}</Text>
            </Box>
            <Box onClick={() => setStep('select')}
              style={{ cursor: 'pointer', padding: '4px 10px', background: 'white', borderRadius: 8 }}>
              <Text style={{ fontSize: 12, color: COLORS.TEXT_SECONDARY }}>Đổi</Text>
            </Box>
          </Box>

          <Input
            label="Mật khẩu"
            type="password"
            placeholder="Nhập mật khẩu"
            value={password}
            onChange={e => { setPassword(e.target.value); setError(''); }}
            status={error ? 'error' : ''}
            errorText={error}
          />

          <Button
            onClick={handleLogin}
            disabled={submitting}
            style={{
              width: '100%', height: 48, marginTop: 8,
              background: submitting ? COLORS.BORDER : COLORS.SUCCESS,
              color: 'white', border: 'none', borderRadius: 14, fontSize: 15, fontWeight: 700,
              boxShadow: submitting ? 'none' : '0 4px 16px rgba(0,200,83,0.3)',
            }}
          >
            {submitting ? '⏳ Đang xác thực...' : '✅ Đăng nhập'}
          </Button>
        </>
      )}
    </Screen>
  );
}

// ─── REQUESTER LOGIN ─────────────────────────────────────────────────────────

function RequesterLoginScreen({ onBack, onSuccess }) {
  const saved = authService.getSavedRequester();
  const [useSaved, setUseSaved] = useState(!!saved);
  const [employeeId, setEmployeeId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});

  const handleContinueSaved = () => {
    onSuccess(authService.loginAsRequester(saved.employeeId, saved.name).user);
  };

  const handleSubmit = () => {
    const e = {};
    if (!employeeId.trim()) e.employeeId = 'Vui lòng nhập mã nhân viên';
    if (!name.trim()) e.name = 'Vui lòng nhập họ tên';
    if (Object.keys(e).length) { setErrors(e); return; }
    onSuccess(authService.loginAsRequester(employeeId, name).user);
  };

  return (
    <Screen onBack={onBack} title="Nhân viên">
      {useSaved && saved ? (
        <>
          <Text style={{ fontSize: 13, color: COLORS.TEXT_MUTED, marginBottom: 20 }}>Tài khoản đã lưu</Text>
          <Box style={{
            background: 'white', borderRadius: 16, padding: '18px 20px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.06)', marginBottom: 16,
            display: 'flex', alignItems: 'center', gap: 14,
          }}>
            <Box style={{
              width: 46, height: 46, borderRadius: 12, background: COLORS.BG_PRIMARY,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
            }}>👤</Box>
            <Box style={{ flex: 1 }}>
              <Text bold style={{ fontSize: 15, color: COLORS.TEXT }}>{saved.name}</Text>
              <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED }}>Mã NV: {saved.employeeId}</Text>
            </Box>
          </Box>
          <Button
            onClick={handleContinueSaved}
            style={{
              width: '100%', height: 48,
              background: COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: 14, fontSize: 15, fontWeight: 700,
              boxShadow: '0 4px 16px rgba(0,106,245,0.3)',
            }}
          >
            ✅ Tiếp tục với tài khoản này
          </Button>
          <Box style={{ marginTop: 10 }}>
            <Button
              onClick={() => { setUseSaved(false); setEmployeeId(''); setName(''); }}
              style={{
                width: '100%', height: 40,
                background: 'transparent', color: COLORS.TEXT_SECONDARY,
                border: `1px solid ${COLORS.BORDER}`, borderRadius: 14, fontSize: 13,
              }}
            >
              Dùng tài khoản khác
            </Button>
          </Box>
        </>
      ) : (
        <>
          <Text style={{ fontSize: 13, color: COLORS.TEXT_MUTED, marginBottom: 20 }}>
            Nhập thông tin — sẽ được lưu cho lần sau
          </Text>
          <Input
            label="Mã nhân viên *"
            placeholder="VD: TIQN-0009"
            value={employeeId}
            onChange={e => { setEmployeeId(e.target.value); setErrors(er => ({ ...er, employeeId: '' })); }}
            status={errors.employeeId ? 'error' : ''}
            errorText={errors.employeeId}
            clearable
          />
          <Input
            label="Họ và tên *"
            placeholder="Nguyễn Văn A"
            value={name}
            onChange={e => { setName(e.target.value); setErrors(er => ({ ...er, name: '' })); }}
            status={errors.name ? 'error' : ''}
            errorText={errors.name}
            clearable
          />
          <Input
            label="Số điện thoại *"
            placeholder="0123456789"
            value={phone}
            onChange={e => { setPhone(e.target.value); setErrors(er => ({ ...er, phone: '' })); }}
            status={errors.phone ? 'error' : ''}
            errorText={errors.phone}
            clearable
          />
          <Button
            onClick={handleSubmit}
            style={{
              width: '100%', height: 48, marginTop: 8,
              background: COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: 14, fontSize: 15, fontWeight: 700,
              boxShadow: '0 4px 16px rgba(0,106,245,0.3)',
            }}
          >
            Tiếp tục →
          </Button>
        </>
      )}
    </Screen>
  );
}

// ─── MANAGER LOGIN ───────────────────────────────────────────────────────────

function ManagerLoginScreen({ onBack, onSuccess }) {
  const [username, setUsername] = useState(authService.getSavedManagerEmail());
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError('Vui lòng nhập đầy đủ tài khoản và mật khẩu');
      return;
    }
    setSubmitting(true); setError('');
    const result = await authService.loginAsManager(username.trim(), password);
    setSubmitting(false);
    if (result.success) onSuccess(result.user);
    else setError(result.error);
  };

  return (
    <Screen onBack={onBack} title="Quản lý / Điều hành">
      <Text style={{ fontSize: 13, color: COLORS.TEXT_MUTED, marginBottom: 20 }}>Đăng nhập bằng tài khoản ERPNext</Text>

      <Input
        label="Tài khoản (email)"
        type="email"
        placeholder="admin@tiqn.com.vn"
        value={username}
        onChange={e => { setUsername(e.target.value); setError(''); }}
        clearable
      />
      <Input
        label="Mật khẩu"
        type="password"
        placeholder="••••••••"
        value={password}
        onChange={e => { setPassword(e.target.value); setError(''); }}
        status={error ? 'error' : ''}
        errorText={error}
      />

      <Button
        onClick={handleLogin}
        disabled={submitting}
        style={{
          width: '100%', height: 48, marginTop: 8,
          background: submitting ? COLORS.BORDER : COLORS.PRIMARY,
          color: 'white', border: 'none', borderRadius: 14, fontSize: 15, fontWeight: 700,
          boxShadow: submitting ? 'none' : '0 4px 16px rgba(0,106,245,0.3)',
        }}
      >
        {submitting ? '⏳ Đang xác thực...' : '⚙️ Đăng nhập'}
      </Button>
    </Screen>
  );
}

// ─── VERSION FOOTER ──────────────────────────────────────────────────────────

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
  const [screen, setScreen] = useState('role');
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const saved = authService.getCurrentUser();
    if (saved) setCurrentUser(saved);
  }, []);

  const handleSuccess = (user) => {
    setCurrentUser(user);
    navigate(ROLE_MAP[user.role]?.key ? `/${user.role === 'requester' ? 'requester' : user.role === 'driver' ? 'driver' : 'dispatcher'}` : '/');
  };

  const handleSwitch = () => {
    authService.logout();
    setCurrentUser(null);
    setScreen('role');
  };

  const handleGoHome = () => {
    const path = currentUser.role === 'requester' ? '/requester' : currentUser.role === 'driver' ? '/driver' : '/dispatcher';
    navigate(path);
  };

  if (currentUser && screen === 'role') {
    return <ResumeScreen user={currentUser} onEnter={handleGoHome} onSwitch={handleSwitch} />;
  }

  if (screen === 'driver') return <DriverLoginScreen onBack={() => setScreen('role')} onSuccess={handleSuccess} />;
  if (screen === 'requester') return <RequesterLoginScreen onBack={() => setScreen('role')} onSuccess={handleSuccess} />;
  if (screen === 'dispatcher') return <ManagerLoginScreen onBack={() => setScreen('role')} onSuccess={handleSuccess} />;

  return <RoleScreen onSelect={setScreen} />;
}
