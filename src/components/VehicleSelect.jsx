import React from 'react';
import { Box, Select, Text } from 'zmp-ui';
import { COLORS } from '../constants/color';
import { VEHICLES } from '../constants/vehicles';

const { Option } = Select;

const VehicleSelect = ({ value, onChange, error, label = 'Chọn xe' }) => {
  return (
    <Box style={{ marginBottom: '16px' }}>
      <Text
        size="small"
        bold
        style={{ display: 'block', marginBottom: '8px', color: COLORS.TEXT }}
      >
        {label} <Text style={{ color: COLORS.ERROR, display: 'inline' }}>*</Text>
      </Text>
      <Select
        placeholder="Chọn xe"
        value={value}
        onChange={(selectedValue) => onChange && onChange(selectedValue)}
        style={{
          width: '100%',
          borderColor: error ? COLORS.ERROR : COLORS.BORDER,
        }}
      >
        {VEHICLES.map((vehicle) => (
          <Option key={vehicle.id} value={vehicle.id} title={vehicle.name}>
            {vehicle.name}
          </Option>
        ))}
      </Select>
      {error && (
        <Text size="xSmall" style={{ color: COLORS.ERROR, marginTop: '4px' }}>
          {error}
        </Text>
      )}
    </Box>
  );
};

export default VehicleSelect;
