import React from 'react';
import { Box, Spinner, Text } from 'zmp-ui';
import { COLORS } from '../constants/color';

const LoadingSpinner = ({ text = 'Đang tải...' }) => {
  return (
    <Box
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '200px',
        gap: '16px',
      }}
    >
      <Spinner visible={true} />
      {text && (
        <Text style={{ color: COLORS.TEXT_SECONDARY, fontSize: '14px' }}>{text}</Text>
      )}
    </Box>
  );
};

export default LoadingSpinner;
