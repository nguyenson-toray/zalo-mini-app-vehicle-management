import { useState, useEffect } from 'react';
import { Box, Button, Input, Select, Spinner, Text, useSnackbar } from 'zmp-ui';
import { openWebview } from 'zmp-sdk/apis';
import { tripService, vehicleService } from '../services/tripService';
import { api } from '../services/erpnextApi';
import { ERP_URL } from '../services/erpnextConfig';
import { COLORS } from '../constants/color';

const { Option } = Select;

const fmtDate = (d) => {
  if (!d) return '';
  const p = d.split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
};

const todayFn = () => new Date().toISOString().split('T')[0];
const monthStart = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

export default function ReportsTab() {
  const { openSnackbar } = useSnackbar();

  const [reportFilters, setReportFilters] = useState({
    startDate: monthStart(),
    endDate: todayFn(),
    vehicle: '',
  });
  const [reportVehicleList, setReportVehicleList] = useState([]);
  const [reportTrips, setReportTrips] = useState([]);
  const [reportSummary, setReportSummary] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    loadReportVehicles();
  }, []);

  const loadReportVehicles = async () => {
    const list = await vehicleService.getVehicles();
    setReportVehicleList(list);
  };

  const loadReport = async () => {
    setReportLoading(true);
    try {
      const { trips: rawTrips, summary: rawSummary } = await tripService.getTripReport(
        reportFilters.startDate, reportFilters.endDate, reportFilters.vehicle || undefined,
      );
      setReportTrips(rawTrips.filter(t => {
        const km = t.totalKm ?? (t.kmStart && t.kmEnd ? t.kmEnd - t.kmStart : 0);
        return t.status === 'completed' && km > 0;
      }));
      setReportSummary(rawSummary);
    } catch (e) { console.error(e); }
    finally { setReportLoading(false); }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await api.downloadTripReportExcel(
        reportFilters.startDate, reportFilters.endDate, reportFilters.vehicle || undefined,
      );
      const excelUrl = res.data?.absolute_url || res.data?.url;
      if (!res.success || !excelUrl) {
        openSnackbar({ text: res.error || 'Không thể tạo file từ server', type: 'error', duration: 3000 });
        return;
      }
      const fileUrl = excelUrl.startsWith('http') ? excelUrl : `${ERP_URL}${excelUrl}`;
      await openWebview({ url: fileUrl });
      openSnackbar({ text: '✅ Đã tải file Excel, kiểm tra file trong mục Download của thiết bị', type: 'success', duration: 4000 });
    } catch (e) {
      console.error(e);
      openSnackbar({ text: 'Lỗi khi mở file', type: 'error', duration: 3000 });
    } finally {
      setExporting(false);
    }
  };

  // Ưu tiên summary.vehicles (array, có biển số, sắp giảm dần theo km)
  // Fallback về km_by_vehicle (object) nếu server cũ
  // fromErpNext converts: name→id, vehicle→vehicleId, license_plate→licensePlate
  const kmByVehicle = Array.isArray(reportSummary?.vehicles)
    ? reportSummary.vehicles.map(v => ({ key: v.vehicleId || v.id, name: v.id, plate: v.licensePlate || '', km: v.km }))
    : reportSummary?.kmByVehicle
      ? Object.entries(reportSummary.kmByVehicle).map(([name, km]) => ({ key: name, name, plate: '', km }))
      : [];
  const maxKm = Math.max(...kmByVehicle.map(v => v.km), 1);
  const rCompletedCount = reportSummary?.completed ?? reportTrips.filter(t => t.status === 'completed').length;
  const rTotalKm = reportSummary?.totalKm ?? reportTrips.reduce((s, t) => s + (t.totalKm || 0), 0);
  const rTotalCost = reportSummary?.totalAdditionalCost ?? 0;

  return (
    <Box style={{ padding: 14, paddingBottom: reportTrips.length > 0 ? 80 : 24 }}>
      {/* Filters */}
      <Box style={{ background: 'white', borderRadius: 14, padding: 14, marginBottom: 12, boxShadow: COLORS.SHADOW_CARD }}>
        <Text bold style={{ fontSize: 14, color: COLORS.TEXT, marginBottom: 12 }}>🔍 Bộ lọc</Text>
        <Box style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
          <Box style={{ flex: 1 }}>
            <Input label="Từ ngày" type="date" value={reportFilters.startDate}
              onChange={(e) => setReportFilters(f => ({ ...f, startDate: e.target.value }))} />
          </Box>
          <Box style={{ flex: 1 }}>
            <Input label="Đến ngày" type="date" value={reportFilters.endDate}
              onChange={(e) => setReportFilters(f => ({ ...f, endDate: e.target.value }))} />
          </Box>
        </Box>
        <Box style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 12, color: COLORS.TEXT_MUTED, marginBottom: 4 }}>Xe</Text>
          <Select value={reportFilters.vehicle || 'all'} onChange={(val) => setReportFilters(f => ({ ...f, vehicle: val === 'all' ? '' : val }))} placeholder="Tất cả xe" closeOnSelect style={{ width: '100%' }}>
            <Option value="all" title="Tất cả xe">Tất cả xe</Option>
            {reportVehicleList.map(v => {
              const name = v.vehicleName || v.name;
              const id = v.id || v.name;
              return <Option key={id} value={id} title={name}>{name}{v.licensePlate ? ` • ${v.licensePlate}` : ''}</Option>;
            })}
          </Select>
        </Box>
        <Button onClick={loadReport} disabled={reportLoading}
          style={{ width: '100%', height: 42, background: COLORS.PURPLE || COLORS.PRIMARY, color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600 }}>
          {reportLoading ? <Spinner /> : '🔍 Xem báo cáo'}
        </Button>
      </Box>

      {/* Summary */}
      <Box style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <Box key="completed" style={{ flex: 1, background: COLORS.BG_PRIMARY, borderRadius: 12, padding: '12px 8px', textAlign: 'center', border: `1px solid ${COLORS.PRIMARY}25` }}>
          <Text bold style={{ fontSize: 18, color: COLORS.PRIMARY }}>{rCompletedCount}</Text>
          <Text style={{ fontSize: 10, color: COLORS.TEXT_MUTED, marginTop: 2 }}>Chuyến HT</Text>
        </Box>
        <Box key="km" style={{ flex: 1, background: COLORS.BG_SUCCESS, borderRadius: 12, padding: '12px 8px', textAlign: 'center', border: `1px solid ${COLORS.SUCCESS}25` }}>
          <Text bold style={{ fontSize: 18, color: COLORS.SUCCESS }}>{rTotalKm.toLocaleString('vi-VN')} km</Text>
          <Text style={{ fontSize: 10, color: COLORS.TEXT_MUTED, marginTop: 2 }}>Tổng KM</Text>
        </Box>
        {rTotalCost > 0 && (
          <Box key="cost" style={{ flex: 1, background: COLORS.BG_WARNING, borderRadius: 12, padding: '12px 8px', textAlign: 'center', border: `1px solid ${COLORS.WARNING}25` }}>
            <Text bold style={{ fontSize: 18, color: COLORS.WARNING }}>{rTotalCost.toLocaleString('vi-VN')} ₫</Text>
            <Text style={{ fontSize: 10, color: COLORS.TEXT_MUTED, marginTop: 2 }}>Chi phí PS</Text>
          </Box>
        )}
      </Box>

      {/* KM chart */}
      {kmByVehicle.length > 0 && (
        <Box style={{ background: 'white', borderRadius: 14, padding: 14, marginBottom: 12, boxShadow: COLORS.SHADOW_CARD }}>
          <Text bold style={{ fontSize: 14, color: COLORS.TEXT, marginBottom: 12 }}>📊 KM theo xe</Text>
          {kmByVehicle.map(v => (
            <Box key={v.key} style={{ marginBottom: 12 }}>
              <Box style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ fontSize: 13, color: COLORS.TEXT }}>
                  {v.name}{v.plate ? ` • ${v.plate}` : ''}
                </Text>
                <Text bold style={{ fontSize: 13, color: COLORS.PRIMARY }}>{v.km.toLocaleString('vi-VN')} km</Text>
              </Box>
              <Box style={{ background: COLORS.BG_MUTED, borderRadius: 6, height: 10, overflow: 'hidden' }}>
                <Box style={{ width: `${(v.km / maxKm) * 100}%`, height: '100%', background: COLORS.HEADER_GRADIENT, borderRadius: 6, minWidth: v.km > 0 ? 4 : 0, transition: 'width 0.3s ease' }} />
              </Box>
            </Box>
          ))}
        </Box>
      )}

      {/* Trip table */}
      {reportTrips.length > 0 && (
        <Box style={{ background: 'white', borderRadius: 14, padding: 14, marginBottom: 12, boxShadow: COLORS.SHADOW_CARD }}>
          <Text bold style={{ fontSize: 14, color: COLORS.TEXT, marginBottom: 12 }}>📋 Danh sách chuyến ({reportTrips.length})</Text>
          <Box style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: COLORS.BG_MUTED }}>
                  <th style={{ padding: '8px 6px', textAlign: 'left', color: COLORS.TEXT_MUTED, fontWeight: 600, whiteSpace: 'nowrap' }}>Ngày</th>
                  <th style={{ padding: '8px 6px', textAlign: 'left', color: COLORS.TEXT_MUTED, fontWeight: 600, whiteSpace: 'nowrap' }}>Xe</th>
                  <th style={{ padding: '8px 6px', textAlign: 'left', color: COLORS.TEXT_MUTED, fontWeight: 600, whiteSpace: 'nowrap' }}>Tài xế</th>
                  <th style={{ padding: '8px 6px', textAlign: 'left', color: COLORS.TEXT_MUTED, fontWeight: 600, whiteSpace: 'nowrap' }}>KM đầu</th>
                  <th style={{ padding: '8px 6px', textAlign: 'left', color: COLORS.TEXT_MUTED, fontWeight: 600, whiteSpace: 'nowrap' }}>KM cuối</th>
                  <th style={{ padding: '8px 6px', textAlign: 'left', color: COLORS.TEXT_MUTED, fontWeight: 600, whiteSpace: 'nowrap' }}>Tổng KM</th>
                </tr>
              </thead>
              <tbody>
                {reportTrips.map((trip, i) => {
                  const totalTripKm = trip.totalKm ?? (trip.kmStart && trip.kmEnd ? trip.kmEnd - trip.kmStart : null);
                  return (
                    <tr key={trip.id || trip.name || i} style={{ borderBottom: `1px solid ${COLORS.BORDER_LIGHT}`, background: i % 2 === 0 ? 'white' : COLORS.BG_LIGHT }}>
                      <td style={{ padding: '7px 6px', color: COLORS.TEXT, whiteSpace: 'nowrap' }}>{fmtDate(trip.date || trip.tripDate)}</td>
                      <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.vehicleName || '—'}</td>
                      <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.driverName || '—'}</td>
                      <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.kmStart?.toLocaleString('vi-VN') || '—'}</td>
                      <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.kmEnd?.toLocaleString('vi-VN') || '—'}</td>
                      <td style={{ padding: '7px 6px', color: COLORS.PRIMARY, fontWeight: 600 }}>{totalTripKm != null ? totalTripKm.toLocaleString('vi-VN') : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Box>
        </Box>
      )}

      {reportTrips.length === 0 && !reportLoading && (
        <Box style={{ textAlign: 'center', padding: '40px 0' }}>
          <Text style={{ fontSize: 40 }}>📭</Text>
          <Text style={{ color: COLORS.TEXT_MUTED, fontSize: 14, marginTop: 8 }}>Không có dữ liệu trong khoảng thời gian này</Text>
        </Box>
      )}

      {/* Fixed bottom: export button */}
      {reportTrips.length > 0 && (
        <Box style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '10px 16px', background: 'white', boxShadow: COLORS.SHADOW_BOTTOM, zIndex: 99 }}>
          <Button onClick={handleExport} disabled={exporting}
            style={{ width: '100%', height: 48, background: COLORS.SUCCESS, color: 'white', border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 600 }}>
            {exporting ? '⏳ Đang tạo file...' : '📥 Tải Excel (.xlsx)'}
          </Button>
        </Box>
      )}
    </Box>
  );
}
