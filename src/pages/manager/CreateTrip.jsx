import React, { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { Page, Box, Button, Input, Select, Text } from 'zmp-ui';
import { DatePicker } from 'zmp-ui';
import VehicleSelect from '../../components/VehicleSelect';
import { DRIVERS } from '../../constants/vehicles';
import { createTrip } from '../../services/tripService';
import { getTodayString, getTimeString } from '../../utils/dateUtils';
import { COLORS } from '../../constants/color';

const { Option } = Select;

const CreateTrip = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    vehicleId: '',
    driverId: '',
    date: getTodayString(),
    time: getTimeString(new Date()),
    from: '',
    to: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    // Clear error when user types
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: '',
      }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.vehicleId) {
      newErrors.vehicleId = 'Vui lòng chọn xe';
    }
    if (!formData.driverId) {
      newErrors.driverId = 'Vui lòng chọn tài xế';
    }
    if (!formData.date) {
      newErrors.date = 'Vui lòng chọn ngày';
    }
    if (!formData.time) {
      newErrors.time = 'Vui lòng chọn giờ';
    }
    if (!formData.from.trim()) {
      newErrors.from = 'Vui lòng nhập điểm đi';
    }
    if (!formData.to.trim()) {
      newErrors.to = 'Vui lòng nhập điểm đến';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      return;
    }

    setLoading(true);
    try {
      const result = await createTrip(formData);
      if (result.success) {
        // Show success message
        alert('Tạo yêu cầu xe thành công!');
        navigate('/manager');
      } else {
        alert('Có lỗi xảy ra: ' + result.error);
      }
    } catch (error) {
      console.error('Error creating trip:', error);
      alert('Có lỗi xảy ra khi tạo yêu cầu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page className="page">
      <Box style={{ padding: '16px' }}>
        <Box className="card-container">
          {/* Vehicle Select */}
          <VehicleSelect
            value={formData.vehicleId}
            onChange={(value) => handleChange('vehicleId', value)}
            error={errors.vehicleId}
          />

          {/* Driver Select */}
          <Box style={{ marginBottom: '16px' }}>
            <Text
              size="small"
              bold
              style={{ display: 'block', marginBottom: '8px', color: COLORS.TEXT }}
            >
              Chọn tài xế <Text style={{ color: COLORS.ERROR, display: 'inline' }}>*</Text>
            </Text>
            <Select
              placeholder="Chọn tài xế"
              value={formData.driverId}
              onChange={(value) => handleChange('driverId', value)}
              style={{
                width: '100%',
                borderColor: errors.driverId ? COLORS.ERROR : COLORS.BORDER,
              }}
            >
              {DRIVERS.map((driver) => (
                <Option key={driver.id} value={driver.id} title={driver.name}>
                  {driver.name} - {driver.phone}
                </Option>
              ))}
            </Select>
            {errors.driverId && (
              <Text size="xSmall" style={{ color: COLORS.ERROR, marginTop: '4px' }}>
                {errors.driverId}
              </Text>
            )}
          </Box>

          {/* Date Input */}
          <Box style={{ marginBottom: '16px' }}>
            <Text
              size="small"
              bold
              style={{ display: 'block', marginBottom: '8px', color: COLORS.TEXT }}
            >
              Ngày <Text style={{ color: COLORS.ERROR, display: 'inline' }}>*</Text>
            </Text>
            <Input
              type="date"
              value={formData.date}
              onChange={(e) => handleChange('date', e.target.value)}
              style={{
                borderColor: errors.date ? COLORS.ERROR : COLORS.BORDER,
              }}
            />
            {errors.date && (
              <Text size="xSmall" style={{ color: COLORS.ERROR, marginTop: '4px' }}>
                {errors.date}
              </Text>
            )}
          </Box>

          {/* Time Input */}
          <Box style={{ marginBottom: '16px' }}>
            <Text
              size="small"
              bold
              style={{ display: 'block', marginBottom: '8px', color: COLORS.TEXT }}
            >
              Giờ <Text style={{ color: COLORS.ERROR, display: 'inline' }}>*</Text>
            </Text>
            <Input
              type="time"
              value={formData.time}
              onChange={(e) => handleChange('time', e.target.value)}
              style={{
                borderColor: errors.time ? COLORS.ERROR : COLORS.BORDER,
              }}
            />
            {errors.time && (
              <Text size="xSmall" style={{ color: COLORS.ERROR, marginTop: '4px' }}>
                {errors.time}
              </Text>
            )}
          </Box>

          {/* From Input */}
          <Box style={{ marginBottom: '16px' }}>
            <Text
              size="small"
              bold
              style={{ display: 'block', marginBottom: '8px', color: COLORS.TEXT }}
            >
              Điểm đi <Text style={{ color: COLORS.ERROR, display: 'inline' }}>*</Text>
            </Text>
            <Input
              placeholder="Nhập điểm đi"
              value={formData.from}
              onChange={(e) => handleChange('from', e.target.value)}
              style={{
                borderColor: errors.from ? COLORS.ERROR : COLORS.BORDER,
              }}
            />
            {errors.from && (
              <Text size="xSmall" style={{ color: COLORS.ERROR, marginTop: '4px' }}>
                {errors.from}
              </Text>
            )}
          </Box>

          {/* To Input */}
          <Box style={{ marginBottom: '16px' }}>
            <Text
              size="small"
              bold
              style={{ display: 'block', marginBottom: '8px', color: COLORS.TEXT }}
            >
              Điểm đến <Text style={{ color: COLORS.ERROR, display: 'inline' }}>*</Text>
            </Text>
            <Input
              placeholder="Nhập điểm đến"
              value={formData.to}
              onChange={(e) => handleChange('to', e.target.value)}
              style={{
                borderColor: errors.to ? COLORS.ERROR : COLORS.BORDER,
              }}
            />
            {errors.to && (
              <Text size="xSmall" style={{ color: COLORS.ERROR, marginTop: '4px' }}>
                {errors.to}
              </Text>
            )}
          </Box>

          {/* Notes Input */}
          <Box style={{ marginBottom: '24px' }}>
            <Text
              size="small"
              bold
              style={{ display: 'block', marginBottom: '8px', color: COLORS.TEXT }}
            >
              Ghi chú
            </Text>
            <textarea
              placeholder="Nhập ghi chú (không bắt buộc)"
              value={formData.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              rows={3}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: '10px',
                border: `1.5px solid ${COLORS.BORDER}`, fontSize: '14px', fontFamily: 'inherit',
                resize: 'none', boxSizing: 'border-box', outline: 'none',
              }}
            />
          </Box>

          {/* Submit Button */}
          <Button
            variant="primary"
            size="large"
            onClick={handleSubmit}
            disabled={loading}
            fullWidth
            style={{
              backgroundColor: COLORS.PRIMARY,
              height: '48px',
              fontSize: '16px',
              fontWeight: 600,
            }}
          >
            {loading ? 'Đang tạo...' : '✅ TẠO YÊU CẦU'}
          </Button>
        </Box>
      </Box>
    </Page>
  );
};

export default CreateTrip;
