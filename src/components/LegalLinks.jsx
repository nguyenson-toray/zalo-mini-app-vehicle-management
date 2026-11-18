import { useState, useEffect } from 'react';
import { Box, Text } from 'zmp-ui';
import { openWebview } from 'zmp-sdk/apis';
import { api } from '../services/erpnextApi';
import { COLORS } from '../constants/color';

/**
 * Link Chính sách bảo mật + Điều khoản sử dụng.
 * URL lấy từ get_config (server), không hardcode.
 * Đặt ở dashboard (dưới RegisterButton) và/hoặc footer.
 */
export default function LegalLinks({ style }) {
  const [legal, setLegal] = useState(null);

  useEffect(() => {
    api.getConfig().then(config => {
      const l = config?.legal;
      if (l) setLegal(l);
    }).catch(() => {});
  }, []);

  // fromErpNext converts snake_case → camelCase
  const privacyUrl = legal?.privacyPolicyUrl || legal?.privacy_policy_url;
  const termsUrl = legal?.termsUrl || legal?.terms_url;

  if (!privacyUrl && !termsUrl) return null;

  const openLink = (url) => {
    if (!url) return;
    openWebview({ url });
  };

  return (
    <Box style={{ display: 'flex', justifyContent: 'center', gap: 16, padding: '8px 0', ...style }}>
      {privacyUrl && (
        <Text
          onClick={() => openLink(privacyUrl)}
          style={{ fontSize: 12, color: COLORS.PRIMARY, textDecoration: 'underline', cursor: 'pointer' }}
        >
          Chính sách bảo mật
        </Text>
      )}
      {termsUrl && (
        <Text
          onClick={() => openLink(termsUrl)}
          style={{ fontSize: 12, color: COLORS.PRIMARY, textDecoration: 'underline', cursor: 'pointer' }}
        >
          Điều khoản sử dụng
        </Text>
      )}
    </Box>
  );
}
