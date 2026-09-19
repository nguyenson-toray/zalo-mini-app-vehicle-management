import { useState, useEffect } from 'react';
import { Box, Button, Checkbox, Page, Select, Sheet, Spinner, Text, useNavigate, useSnackbar } from 'zmp-ui';
import { requestService } from '../../services/tripService';
import { COLORS } from '../../constants/color';
import RequestCard from '../../components/RequestCard';
import AppHeader from '../../components/AppHeader';

const { Option } = Select;

export default function PendingRequests() {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState([]);
  const [rejectSheet, setRejectSheet] = useState({ open: false, requestId: null });
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => { loadData(); }, [filter]);

  const loadData = async () => {
    setLoading(true);
    setSelected([]);
    const data = await requestService.getRequests(filter);
    setRequests(data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    setLoading(false);
  };

  const isPending = filter === 'pending';

  const combinableIds = (() => {
    if (!isPending) return new Set();
    const ids = new Set();
    for (let i = 0; i < requests.length; i++) {
      for (let j = i + 1; j < requests.length; j++) {
        const a = requests[i], b = requests[j];
        if (a.fromLocation !== b.fromLocation || a.toLocation !== b.toLocation) continue;
        if (Math.abs(new Date(a.requestTime) - new Date(b.requestTime)) <= 30 * 60 * 1000) {
          ids.add(a.id); ids.add(b.id);
        }
      }
    }
    return ids;
  })();

  const handleReject = (req) => { setRejectSheet({ open: true, requestId: req.id }); setRejectReason(''); };

  const confirmReject = async () => {
    if (!rejectReason.trim()) { openSnackbar({ text: 'Vui lòng nhập lý do', type: 'error', duration: 2000 }); return; }
    const result = await requestService.rejectRequest(rejectSheet.requestId, rejectReason);
    if (result.success) {
      openSnackbar({ text: 'Đã từ chối yêu cầu', type: 'success', duration: 2000 });
      setRejectSheet({ open: false, requestId: null });
      loadData();
    }
  };

  const toggleSelect = (id) => setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  return (
    <Page>
      <AppHeader gradient={COLORS.HEADER_GRADIENT} title="Quản lý yêu cầu" onBack={() => navigate(-1)} />

      <Box style={{ padding: '12px 16px' }}>
        <Select value={filter} onChange={(val) => setFilter(val)} style={{ width: '100%' }}>
          <Option value="pending" title="Chờ duyệt" />
          <Option value="assigned" title="Đã xếp xe" />
          <Option value="rejected" title="Từ chối" />
          <Option value="cancelled" title="Đã hủy" />
        </Select>
      </Box>

      {/* Action bar */}
      {isPending && (
        <Box style={{ background: selected.length > 0 ? COLORS.PRIMARY : COLORS.BG_MUTED, padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {selected.length > 0 ? (
            <>
              <Text style={{ color: 'white', fontSize: '14px' }}>Đã chọn {selected.length} yêu cầu</Text>
              <Button
                onClick={() => {
                  const selectedData = requests.filter(r => selected.includes(r.name || r.id));
                  navigate('/dispatcher/trip/create', { state: { requestIds: selected, requests: selectedData } });
                }}
                style={{ background: 'white', color: COLORS.PRIMARY, border: 'none', borderRadius: '8px', fontSize: '13px' }}
              >
                {selected.length > 1 ? '🚗 Ghép chuyến' : '🚗 Tạo chuyến'}
              </Button>
            </>
          ) : (
            <>
              <Text style={{ fontSize: '13px', color: COLORS.TEXT_SECONDARY }}>Chọn yêu cầu hoặc</Text>
              <Button
                onClick={() => navigate('/dispatcher/trip/create')}
                style={{ background: COLORS.SUCCESS, color: 'white', border: 'none', borderRadius: '8px', fontSize: '13px' }}
              >
                + Tạo chuyến mới
              </Button>
            </>
          )}
        </Box>
      )}

      <Box style={{ padding: '0 16px 16px' }}>
        {loading ? (
          <Box style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}><Spinner /></Box>
        ) : requests.length === 0 ? (
          <Box style={{ textAlign: 'center', padding: '48px 0' }}>
            <Text style={{ color: COLORS.TEXT_SECONDARY, fontSize: '14px' }}>Không có yêu cầu nào</Text>
          </Box>
        ) : (
          requests.map(req => (
            <Box key={req.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              {isPending && (
                <Box style={{ paddingTop: '14px', flexShrink: 0 }}>
                  <Checkbox checked={selected.includes(req.id)} onChange={() => toggleSelect(req.id)} />
                </Box>
              )}
              <Box style={{ flex: 1, position: 'relative' }}>
                {isPending && combinableIds.has(req.id) && (
                  <Box style={{ position: 'absolute', top: 8, right: 8, zIndex: 3, background: COLORS.PRIMARY, borderRadius: 10, padding: '2px 8px' }}>
                    <Text style={{ fontSize: 10, color: 'white', fontWeight: 700 }}>Có thể gom</Text>
                  </Box>
                )}
                <RequestCard
                  request={req}
                  onClick={() => navigate(`/dispatcher/request/${req.id}`)}
                  onReject={isPending ? handleReject : null}
                  showActions={true}
                />
              </Box>
            </Box>
          ))
        )}
      </Box>

      {/* Reject Sheet */}
      <Sheet
        visible={rejectSheet.open}
        onClose={() => setRejectSheet({ open: false, requestId: null })}
        title="Lý do từ chối"
        height={300}
        swipeToClose
      >
        <Box style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <textarea
            placeholder="Nhập lý do từ chối..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
            maxLength={200}
            style={{
              width: '100%', padding: '10px 12px', borderRadius: '10px',
              border: `1.5px solid ${COLORS.BORDER}`, fontSize: '14px', fontFamily: 'inherit',
              resize: 'none', boxSizing: 'border-box', outline: 'none',
            }}
          />
          <Box style={{ display: 'flex', gap: '8px' }}>
            <Button onClick={() => setRejectSheet({ open: false, requestId: null })} style={{ flex: 1, background: COLORS.BG_PAGE, color: COLORS.TEXT_SECONDARY, border: 'none', borderRadius: '8px', height: '44px' }}>Hủy</Button>
            <Button onClick={confirmReject} style={{ flex: 1, background: COLORS.ERROR, color: 'white', border: 'none', borderRadius: '8px', height: '44px' }}>Từ chối</Button>
          </Box>
        </Box>
      </Sheet>

    </Page>
  );
}
