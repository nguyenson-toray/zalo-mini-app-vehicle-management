import { useState, useEffect } from 'react';
import { Box, Button, Input, Page, Select, Spinner, Text, useNavigate } from 'zmp-ui';
const { Option } = Select;
import { openDocument, downloadFile } from 'zmp-sdk/apis';
import AppHeader from '../../components/AppHeader';
import { tripService, vehicleService } from '../../services/tripService';
import { api } from '../../services/erpnextApi';
import { ERP_URL } from '../../services/erpnextConfig';
import { COLORS } from '../../constants/color';

const today = () => new Date().toISOString().split('T')[0];
const monthStart = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

const fmtDate = (d) => {
  if (!d) return '';
  const p = d.split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
};

const fmtTime = (dt) => {
  if (!dt) return '—';
  // "2026-09-15 09:05:00" hoặc ISO string
  const s = dt.replace('T', ' ').replace('Z', '');
  const t = new Date(s.includes(' ') ? s.replace(' ', 'T') : s);
  if (isNaN(t)) return dt.slice(11, 16) || dt;
  return t.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
};

export default function Reports() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    startDate: monthStart(),
    endDate: today(),
    vehicle: '',      // ERPNext name (TIQN-VEH-001) hoặc ''
  });
  const [vehicleList, setVehicleList] = useState([]); // từ get_vehicles
  const [trips, setTrips] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportUrl, setExportUrl] = useState(null); // fallback khi openDocument không khả dụng

  useEffect(() => {
    loadVehicles();
    loadReport();
  }, []);

  const loadVehicles = async () => {
    const list = await vehicleService.getVehicles();
    setVehicleList(list);
  };

  const loadReport = async () => {
    setLoading(true);
    const { trips: rawTrips, summary: rawSummary } = await tripService.getTripReport(
      filters.startDate,
      filters.endDate,
      filters.vehicle || undefined,
    );
    // Chỉ lấy chuyến hoàn thành & có km > 0
    const filtered = rawTrips.filter(t => {
      const isCompleted = t.status === 'completed';
      const km = t.totalKm ?? (t.kmStart && t.kmEnd ? t.kmEnd - t.kmStart : 0);
      return isCompleted && km > 0;
    });
    setTrips(filtered);
    setSummary(rawSummary);
    setLoading(false);
  };

  const handleExport = async () => {
    setExporting(true);
    setExportUrl(null);
    try {
      const res = await api.downloadTripReportExcel(
        filters.startDate,
        filters.endDate,
        filters.vehicle || undefined,
      );
      if (!res.success || !res.data?.url) {
        alert(res.error || 'Không thể tạo file từ server');
        return;
      }

      const fileUrl = res.data.url.startsWith('http')
        ? res.data.url
        : `${ERP_URL}${res.data.url}`;
      const title = res.data.filename || 'Báo cáo xe';

      try {
        // Trên Zalo phone thật: mở document viewer với nút Download
        await openDocument({ url: fileUrl, title, download: true });
      } catch {
        // Thử dùng downloadFile nếu openDocument không hỗ trợ
        try {
          await downloadFile({ url: fileUrl });
        } catch {
          // Simulator hoặc browser: hiện URL để copy/mở thủ công
          setExportUrl(fileUrl);
        }
      }
    } catch (e) {
      console.error(e);
      alert('Lỗi kết nối khi tạo file');
    } finally {
      setExporting(false);
    }
  };

  // KM by vehicle từ server summary
  const kmByVehicle = summary?.kmByVehicle
    ? Object.entries(summary.kmByVehicle).map(([name, km]) => ({ name, km }))
    : [];
  const maxKm = Math.max(...kmByVehicle.map(v => v.km), 1);

  const completedCount = summary?.completed ?? trips.filter(t => t.status === 'completed').length;
  const totalKm = summary?.totalKm ?? trips.reduce((s, t) => s + (t.totalKm || 0), 0);
  const totalCost = summary?.totalAdditionalCost ?? 0;

  return (
    <Page>
      <AppHeader
        gradient={COLORS.PURPLE}
        title="Báo cáo & Thống kê"
        onBack={() => navigate(-1)}
      />

      <Box style={{ padding: '14px', paddingBottom: '16px' }}>
        {/* Filters */}
        <Box style={{ background: 'white', borderRadius: '14px', padding: '14px', marginBottom: '12px', boxShadow: COLORS.SHADOW_CARD }}>
          <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '12px' }}>🔍 Bộ lọc</Text>

          <Box style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
            <Box style={{ flex: 1 }}>
              <Input label="Từ ngày" type="date" value={filters.startDate}
                onChange={(e) => setFilters(f => ({ ...f, startDate: e.target.value }))} />
            </Box>
            <Box style={{ flex: 1 }}>
              <Input label="Đến ngày" type="date" value={filters.endDate}
                onChange={(e) => setFilters(f => ({ ...f, endDate: e.target.value }))} />
            </Box>
          </Box>

          <Box style={{ marginBottom: '12px' }}>
            <Text style={{ fontSize: '12px', color: COLORS.TEXT_MUTED, marginBottom: '4px' }}>Xe</Text>
            <Select
              value={filters.vehicle}
              onChange={(val) => setFilters(f => ({ ...f, vehicle: val || '' }))}
              placeholder="Tất cả xe"
              style={{ width: '100%' }}
            >
              {vehicleList.map(v => {
                const name = v.vehicleName || v.name;
                const id = v.id || v.name;
                return (
                  <Option key={id} value={id} title={name}>
                    {name}{v.licensePlate ? ` • ${v.licensePlate}` : ''}
                  </Option>
                );
              })}
            </Select>
          </Box>

          <Button
            onClick={loadReport}
            disabled={loading}
            style={{ width: '100%', height: '42px', background: COLORS.PURPLE, color: 'white', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: 600 }}
          >
            {loading ? <Spinner /> : '🔍 Xem báo cáo'}
          </Button>
        </Box>

        {/* Summary stats */}
        <Box style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
          {[
            { label: 'Chuyến hoàn thành', value: completedCount, color: COLORS.PRIMARY, bg: COLORS.BG_PRIMARY },
            { label: 'Tổng KM', value: `${totalKm.toLocaleString('vi-VN')} km`, color: COLORS.SUCCESS, bg: COLORS.BG_SUCCESS },
            ...(totalCost > 0 ? [{ label: 'Chi phí phát sinh', value: `${totalCost.toLocaleString('vi-VN')} ₫`, color: COLORS.WARNING, bg: COLORS.BG_WARNING }] : []),
          ].map(s => (
            <Box key={s.label} style={{
              flex: 1, background: s.bg, borderRadius: '12px', padding: '12px 8px',
              textAlign: 'center', border: `1px solid ${s.color}25`
            }}>
              <Text bold style={{ fontSize: '18px', color: s.color }}>{s.value}</Text>
              <Text style={{ fontSize: '10px', color: COLORS.TEXT_MUTED, marginTop: '2px' }}>{s.label}</Text>
            </Box>
          ))}
        </Box>

        {/* KM by vehicle chart */}
        {kmByVehicle.length > 0 && (
          <Box style={{ background: 'white', borderRadius: '14px', padding: '14px', marginBottom: '12px', boxShadow: COLORS.SHADOW_CARD }}>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '12px' }}>📊 KM theo xe</Text>
            {kmByVehicle.map(v => (
              <Box key={v.name} style={{ marginBottom: '12px' }}>
                <Box style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <Text style={{ fontSize: '13px', color: COLORS.TEXT }}>{v.name}</Text>
                  <Text bold style={{ fontSize: '13px', color: COLORS.PRIMARY }}>{v.km.toLocaleString('vi-VN')} km</Text>
                </Box>
                <Box style={{ background: COLORS.BG_MUTED, borderRadius: '6px', height: '10px', overflow: 'hidden' }}>
                  <Box style={{
                    width: `${(v.km / maxKm) * 100}%`, height: '100%',
                    background: COLORS.HEADER_GRADIENT,
                    borderRadius: '6px', minWidth: v.km > 0 ? '4px' : 0,
                    transition: 'width 0.3s ease',
                  }} />
                </Box>
              </Box>
            ))}
          </Box>
        )}

        {/* Trip list */}
        {trips.length > 0 && (
          <Box style={{ background: 'white', borderRadius: '14px', padding: '14px', marginBottom: '12px', boxShadow: COLORS.SHADOW_CARD }}>
            <Text bold style={{ fontSize: '14px', color: COLORS.TEXT, marginBottom: '12px' }}>
              📋 Danh sách chuyến ({trips.length})
            </Text>
            <Box style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: COLORS.BG_MUTED }}>
                    {['Ngày', 'Xe', 'Tài xế', 'Bắt đầu', 'Kết thúc', 'KM đầu', 'KM cuối', 'Tổng KM'].map(h => (
                      <th key={h} style={{ padding: '8px 6px', textAlign: 'left', color: COLORS.TEXT_MUTED, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {trips.map((trip, i) => {
                    const totalTripKm = trip.totalKm ?? (trip.kmStart && trip.kmEnd ? trip.kmEnd - trip.kmStart : null);
                    return (
                      <tr key={trip.id || trip.name} style={{ borderBottom: `1px solid ${COLORS.BORDER_LIGHT}`, background: i % 2 === 0 ? 'white' : COLORS.BG_LIGHT }}>
                        <td style={{ padding: '7px 6px', color: COLORS.TEXT, whiteSpace: 'nowrap' }}>{fmtDate(trip.date || trip.tripDate)}</td>
                        <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.vehicleName || '—'}</td>
                        <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.driverName || '—'}</td>
                        <td style={{ padding: '7px 6px', color: COLORS.TEXT, whiteSpace: 'nowrap' }}>{fmtTime(trip.checkinTime)}</td>
                        <td style={{ padding: '7px 6px', color: COLORS.TEXT, whiteSpace: 'nowrap' }}>{fmtTime(trip.checkoutTime)}</td>
                        <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.kmStart?.toLocaleString('vi-VN') || '—'}</td>
                        <td style={{ padding: '7px 6px', color: COLORS.TEXT }}>{trip.kmEnd?.toLocaleString('vi-VN') || '—'}</td>
                        <td style={{ padding: '7px 6px', color: COLORS.PRIMARY, fontWeight: 600 }}>
                          {totalTripKm != null ? totalTripKm.toLocaleString('vi-VN') : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Box>
          </Box>
        )}

        {trips.length === 0 && !loading && (
          <Box style={{ textAlign: 'center', padding: '40px 0' }}>
            <Text style={{ fontSize: '40px' }}>📭</Text>
            <Text style={{ color: COLORS.TEXT_MUTED, fontSize: '14px', marginTop: '8px' }}>
              Không có dữ liệu trong khoảng thời gian này
            </Text>
          </Box>
        )}

        <Button
          onClick={handleExport}
          disabled={exporting}
          style={{
            width: '100%', height: '50px', background: COLORS.SUCCESS, color: 'white',
            border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: 600,
            marginBottom: '10px',
          }}
        >
          {exporting ? '⏳ Đang tạo file...' : '📥 Tải Excel (.xlsx)'}
        </Button>

        {/* Fallback URL — hiện khi openDocument không khả dụng (simulator/browser) */}
        {exportUrl && (
          <Box style={{
            background: COLORS.BG_PAGE, borderRadius: '10px', padding: '12px 14px',
            border: `1.5px dashed ${COLORS.SUCCESS}`,
          }}>
            <Text style={{ fontSize: '12px', color: COLORS.TEXT_SECONDARY, marginBottom: '6px' }}>
              📎 File đã tạo — copy link và mở trong trình duyệt:
            </Text>
            <Box style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <Text style={{
                fontSize: '11px', color: COLORS.PRIMARY, wordBreak: 'break-all', flex: 1,
                background: 'white', padding: '6px 8px', borderRadius: '6px',
                border: `1px solid ${COLORS.BORDER}`,
              }}>
                {exportUrl}
              </Text>
              <Button
                size="small"
                onClick={() => {
                  navigator.clipboard?.writeText(exportUrl)
                    .then(() => alert('Đã copy link!'))
                    .catch(() => alert('Copy thủ công: ' + exportUrl));
                }}
                style={{
                  background: COLORS.PRIMARY, color: 'white', border: 'none',
                  borderRadius: '8px', padding: '8px 10px', flexShrink: 0, fontSize: '12px',
                }}
              >
                Copy
              </Button>
            </Box>
          </Box>
        )}
      </Box>

    </Page>
  );
}
