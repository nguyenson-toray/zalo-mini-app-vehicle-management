import { useState, useEffect } from 'react';
import { Box, Button, Page, Spinner, Text, useNavigate, useSnackbar } from 'zmp-ui';
import AppHeader from '../../components/AppHeader';
import { vehicleService } from '../../services/tripService';
import { DRIVERS, VEHICLE_STATUS_CONFIG, VEHICLE_STATUS } from '../../constants/vehicles';
import { COLORS } from '../../constants/color';

export default function VehicleStatus() {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusModal, setStatusModal] = useState(null); // { vehicleId, currentStatus }

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    const data = await vehicleService.getVehicleStatus();
    setVehicles(data);
    setLoading(false);
  };

  const handleStatusChange = async (vehicleId, newStatus) => {
    const result = await vehicleService.updateVehicleStatus(vehicleId, newStatus);
    if (result.success) {
      openSnackbar({ text: 'Đã cập nhật trạng thái xe', type: 'success', duration: 2000 });
      setStatusModal(null);
      loadData();
    } else {
      openSnackbar({ text: 'Cập nhật thất bại', type: 'error', duration: 2000 });
    }
  };

  const statusButtons = [
    { status: VEHICLE_STATUS.AVAILABLE, label: '🟢 Sẵn sàng', color: COLORS.SUCCESS, bg: COLORS.BG_SUCCESS },
    { status: VEHICLE_STATUS.MAINTENANCE, label: '🟡 Bảo trì', color: COLORS.WARNING, bg: COLORS.BG_WARNING },
    { status: VEHICLE_STATUS.BROKEN, label: '🔴 Hỏng hóc', color: COLORS.ERROR, bg: COLORS.BG_ERROR },
  ];

  return (
    <Page>
      <AppHeader
        gradient={COLORS.HEADER_GRADIENT}
        title="Trạng thái xe"
        onBack={() => navigate(-1)}

      />

      <Box style={{ padding: '14px' }}>
        {loading ? (
          <Box style={{ display: "flex", justifyContent: "center", padding: "40px 0" }}><Spinner /></Box>
        ) : (
          vehicles.map(vehicle => {
            const cfg = VEHICLE_STATUS_CONFIG[vehicle.status] || VEHICLE_STATUS_CONFIG.available;
            const driver = DRIVERS.find(d => d.vehicleId === vehicle.id);

            return (
              <Box
                key={vehicle.id}
                style={{
                  background: 'white', borderRadius: '16px', padding: '16px',
                  marginBottom: '12px', boxShadow: COLORS.SHADOW_ELEVATED,
                  borderLeft: `5px solid ${cfg.color}`,
                }}
              >
                {/* Vehicle header */}
                <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <Box>
                    <Text bold style={{ fontSize: '17px', color: COLORS.TEXT }}>
                      {cfg.icon} {vehicle.name}
                    </Text>
                    <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED }}>{vehicle.plate}</Text>
                  </Box>
                  <Box style={{
                    background: `${cfg.color}18`, borderRadius: '20px',
                    padding: '5px 12px', border: `1px solid ${cfg.color}40`
                  }}>
                    <Text bold style={{ fontSize: '13px', color: cfg.color }}>{cfg.label}</Text>
                  </Box>
                </Box>

                {/* Driver info */}
                {driver && (
                  <Box style={{
                    background: COLORS.BG_MUTED, borderRadius: '10px',
                    padding: '10px 12px', marginBottom: '12px'
                  }}>
                    <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginBottom: '2px' }}>Tài xế phụ trách</Text>
                    <Text bold style={{ fontSize: '14px', color: COLORS.TEXT }}>👤 {driver.name}</Text>
                    <Text style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY }}>📞 {driver.phone}</Text>
                  </Box>
                )}

                {/* Current trip if in_trip */}
                {vehicle.currentTrip && (
                  <Box style={{
                    background: COLORS.BG_SUCCESS, borderRadius: '10px',
                    padding: '10px 12px', marginBottom: '12px',
                    border: `1px solid ${COLORS.SUCCESS}`,
                  }}>
                    <Text bold style={{ fontSize: '12px', color: COLORS.SUCCESS, marginBottom: '4px' }}>🚗 Đang thực hiện chuyến</Text>
                    <Text style={{ fontSize: '12px', color: COLORS.TEXT }}>
                      {vehicle.currentTrip.fromLocation} → {vehicle.currentTrip.toLocation}
                    </Text>
                    <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED }}>
                      Khởi hành: {vehicle.currentTrip.departTime}
                    </Text>
                  </Box>
                )}

                {/* Change status buttons */}
                <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginBottom: '8px' }}>Cập nhật trạng thái:</Text>
                <Box style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {statusButtons.map(btn => (
                    <Button
                      key={btn.status}
                      disabled={vehicle.status === btn.status || vehicle.status === 'in_trip'}
                      onClick={() => {
                        if (vehicle.status === 'in_trip') return;
                        handleStatusChange(vehicle.id, btn.status);
                      }}
                      style={{
                        flex: 1, height: '36px', fontSize: '12px',
                        background: vehicle.status === btn.status ? btn.bg : 'white',
                        color: vehicle.status === btn.status ? btn.color : COLORS.TEXT_MUTED,
                        border: `1.5px solid ${vehicle.status === btn.status ? btn.color : COLORS.BORDER}`,
                        borderRadius: '8px',
                        opacity: (vehicle.status === 'in_trip' && btn.status !== 'in_trip') ? 0.4 : 1,
                      }}
                    >
                      {btn.label}
                    </Button>
                  ))}
                </Box>

                {vehicle.status === 'in_trip' && (
                  <Text style={{ fontSize: '11px', color: COLORS.TEXT_MUTED, marginTop: '8px', textAlign: 'center' }}>
                    ⚠️ Chỉ thay đổi trạng thái sau khi chuyến kết thúc
                  </Text>
                )}
              </Box>
            );
          })
        )}
      </Box>

    </Page>
  );
}
