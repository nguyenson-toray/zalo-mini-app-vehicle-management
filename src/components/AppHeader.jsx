import { Header, Box, Text } from 'zmp-ui';
import { COLORS } from '../constants/color';

/**
 * AppHeader — wrapper around ZaUI Header.
 *
 * Dashboard mode (subtitle provided):
 *   Fixed bar: logo + appName + rightContent(bell)
 *   Hero band: userName + roleBadge + children (datepicker etc.)
 *
 * Sub-page mode (onBack provided):
 *   Fixed bar: back + title
 */
export default function AppHeader({ gradient, title, subtitle, onBack, rightContent, userName, roleLabel, userId, userPhone, userAvatar, onCopyId, children, inlineChildren = true }) {
  const bg = gradient || COLORS.HEADER_GRADIENT;
  const isDashboard = !!subtitle;
  const hasHero = isDashboard || children;

  return (
    <>
      <div style={{
        '--zaui-light-header-background-color': bg,
        '--zaui-light-header-color': COLORS.TEXT_WHITE,
        '--zaui-light-header-divider': 'transparent',
        position: 'relative',
      }}>
        <Header
          title={isDashboard ? subtitle : title}
          showBackIcon={!!onBack}
          onBackClick={onBack}
        />
        {rightContent && (
          <div style={{
            position: 'absolute', top: 0,
            right: 12, height: 44, display: 'flex', alignItems: 'center', zIndex: 11,
          }}>
            {rightContent}
          </div>
        )}
      </div>

      <div style={{ height: 'calc(var(--zaui-safe-area-inset-top, 0px) + 44px)', flexShrink: 0 }} />

      {hasHero && (
        <Box style={{ background: bg, padding: '4px 16px 14px' }}>
          {/* User name + role row (+ inline children like datepicker) */}
          {isDashboard && (userName || roleLabel) && (
            <Box>
              <Box style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {userAvatar && (
                  <img
                    src={userAvatar}
                    alt=""
                    style={{ width: 32, height: 32, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.4)', flexShrink: 0, objectFit: 'cover' }}
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                )}
                <Text bold style={{ color: COLORS.TEXT_WHITE, fontSize: 15, flexShrink: 0 }}>
                  {userName || title}
                </Text>
                {roleLabel && (
                  <Box style={{
                    background: 'rgba(255,255,255,0.2)', borderRadius: 10,
                    padding: '2px 10px', flexShrink: 0,
                  }}>
                    <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: 600 }}>{roleLabel}</Text>
                  </Box>
                )}
                {inlineChildren && children && <Box style={{ flex: 1, minWidth: 0 }}>{children}</Box>}
              </Box>
              {(userId || userPhone) && (
                <Box style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2, flexWrap: 'wrap' }}>
                  {userPhone && (
                    <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>
                      📞 {userPhone}
                    </Text>
                  )}
                  {userId && (
                    <Box
                      onClick={() => {
                        try {
                          if (navigator.clipboard && navigator.clipboard.writeText) {
                            navigator.clipboard.writeText(String(userId));
                          } else {
                            const ta = document.createElement('textarea');
                            ta.value = String(userId);
                            ta.style.position = 'fixed';
                            ta.style.opacity = '0';
                            document.body.appendChild(ta);
                            ta.select();
                            document.execCommand('copy');
                            document.body.removeChild(ta);
                          }
                        } catch (_) { /* ignore */ }
                        onCopyId?.();
                      }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}
                    >
                      <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11 }}>
                        ID: {userId}
                      </Text>
                      <Text style={{ fontSize: 11, opacity: 0.5 }}>📋</Text>
                    </Box>
                  )}
                </Box>
              )}
            </Box>
          )}
          {/* Non-inline children rendered below the name row */}
          {isDashboard && (!inlineChildren || !(userName || roleLabel)) && children}
          {!isDashboard && !children && (
            <Text bold style={{ color: COLORS.TEXT_WHITE, fontSize: '18px', lineHeight: 1.3 }}>{title}</Text>
          )}
          {!isDashboard && children}
        </Box>
      )}
    </>
  );
}
