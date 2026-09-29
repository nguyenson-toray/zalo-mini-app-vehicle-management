import { useState } from 'react';
import { Box, Button, Sheet, Text } from 'zmp-ui';
import { openChat, followOA, getUserInfo } from 'zmp-sdk/apis';
import { authService } from '../services/authService';
import { api } from '../services/erpnextApi';
import { COLORS } from '../constants/color';

const OA_ID = '540203620506122131';


export default function ChatButton({ targetUserId, targetName, message, variant = 'icon', bottom }) {
  const [showSheet, setShowSheet] = useState(false);
  const [loading, setLoading] = useState(false);
  const [imgError, setImgError] = useState(false);

  const handleChat = async () => {
    if (!targetUserId) {
      setShowSheet(true);
      return;
    }
    try {
      await openChat({ type: 'user', id: String(targetUserId), message: message || '' });
    } catch (err) {
    }
  };

  const handleFollowOA = async () => {
    setLoading(true);
    try {
      await followOA({ id: OA_ID });
      const { userInfo } = await getUserInfo({ autoRequestPermission: false });
      const newIdByOA = userInfo?.idByOA || '';
      if (newIdByOA) {
        const user = authService.getCurrentUser();
        if (user?.zaloUserId) {
          await api.updateZaloRoleMap(user.zaloUserId, { id_by_oa: newIdByOA });
        }
      }
    } catch (err) {
    }
    setLoading(false);
    setShowSheet(false);
  };

  const renderSheet = () => (
    <Sheet visible={showSheet} onClose={() => setShowSheet(false)} autoHeight>
      <Box flex flexDirection="column" p={4}>
        {!imgError && (
          <Box style={{ borderRadius: 8, overflow: 'hidden' }}>
            <img
              src="/OA Toray.jpg"
              alt="OA Toray"
              style={{ width: '70%', display: 'block', borderRadius: 8 }}
              onError={() => setImgError(true)}
            />
          </Box>
        )}
        <Box my={4}>
          <Text.Title size="small">
            {"ℹ️ Zalo OA "}
            <strong>Toray International VN - CN Quảng Ngãi</strong>
            {" là trang thông tin chính thức của công ty trên nền tảng mạng xã hội Zalo."}
          </Text.Title>
        </Box>
        <Box style={{ overflowY: 'auto' }}>
          <Text>
            {"👉 Bạn cần bấm "}
            <strong>Quan tâm</strong>
            {" để sử dụng đầy đủ tính năng."}
          </Text>
        </Box>
        <Box flex flexDirection="row" mt={1} pt={6}>
          <Box pr={1} style={{ flex: 1 }}>
            <Button fullWidth variant="secondary" onClick={() => setShowSheet(false)}>
              {"Để sau"}
            </Button>
          </Box>
          <Box pl={1} style={{ flex: 1 }}>
            <Button fullWidth loading={loading} onClick={handleFollowOA}>
              {"Quan tâm"}
            </Button>
          </Box>
        </Box>
      </Box>
    </Sheet>
  );

  if (variant === 'floating') {
    return (
      <>
        <Box
          onClick={handleChat}
          style={{
            position: 'fixed', bottom: bottom || 20, right: 16, zIndex: 999,
            width: 52, height: 52, borderRadius: '50%',
            background: COLORS.PRIMARY,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
          }}
        >
          <Text style={{ fontSize: 24, color: 'white' }}>💬</Text>
        </Box>
        {renderSheet()}
      </>
    );
  }

  if (variant === 'icon') {
    return (
      <>
        <Box
          onClick={handleChat}
          style={{
            width: 36, height: 36, borderRadius: '50%',
            background: 'rgba(255,255,255,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <Text style={{ fontSize: 20 }}>💬</Text>
        </Box>
        {renderSheet()}
      </>
    );
  }

  // variant === 'button'
  return (
    <>
      <Box
        onClick={(e) => { e.stopPropagation(); handleChat(); }}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          background: COLORS.BG_PRIMARY, borderRadius: 8,
          padding: '4px 10px', cursor: 'pointer',

        }}
      >
        <Text style={{ fontSize: 14 }}>💬</Text>
        <Text style={{ fontSize: 12, color: COLORS.PRIMARY, fontWeight: 600 }}>
          {targetName ? `Chat ${targetName}` : 'Chat'}
        </Text>
      </Box>
      {renderSheet()}
    </>
  );
}
