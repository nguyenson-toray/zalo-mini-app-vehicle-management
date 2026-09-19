import { useState, useEffect } from 'react';
import { Box, List, Page, Select, Spinner, Text, useNavigate } from 'zmp-ui';
import { authService } from '../../services/authService';
import { requestService } from '../../services/tripService';
import StatusBadge from '../../components/StatusBadge';
import AppHeader from '../../components/AppHeader';
import { COLORS } from '../../constants/color';

const { Option } = Select;

const STATUS_BORDER = {
  pending: COLORS.WARNING,
  approved: COLORS.PRIMARY,
  assigned: COLORS.SUCCESS,
  cancelled: COLORS.DISABLED,
  rejected: COLORS.ERROR,
};

export default function MyRequests() {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!user) { navigate('/'); return; }
    loadRequests();
  }, []);

  const loadRequests = async () => {
    setLoading(true);
    const data = await requestService.getMyRequests(user.employeeId);
    setRequests(data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    setLoading(false);
  };

  const filtered = filter === 'all' ? requests : requests.filter(r => r.status === filter);

  return (
    <Page>
      <AppHeader gradient={COLORS.PRIMARY} title="Lịch sử yêu cầu" onBack={() => navigate(-1)} />

      <Box style={{ padding: '12px 16px' }}>
        <Select
          placeholder="Lọc trạng thái"
          value={filter}
          onChange={(val) => setFilter(val)}
          style={{ width: '100%' }}
        >
          <Option value="all" title="Tất cả" />
          <Option value="pending" title="Chờ duyệt" />
          <Option value="assigned" title="Đã xếp xe" />
          <Option value="rejected" title="Từ chối" />
          <Option value="cancelled" title="Đã hủy" />
        </Select>
      </Box>

      <Box style={{ padding: '0 16px 16px' }}>
        {loading ? (
          <Box style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
            <Spinner />
          </Box>
        ) : filtered.length === 0 ? (
          <Box style={{ textAlign: 'center', padding: '48px 0' }}>
            <Text style={{ fontSize: '14px', color: COLORS.TEXT_SECONDARY }}>Không có yêu cầu nào</Text>
          </Box>
        ) : (
          <List>
            {filtered.map(req => (
              <List.Item
                key={req.id}
                title={`${req.fromLocation} → ${req.toLocation}`}
                subtitle={
                  req.requestTime
                    ? new Date(req.requestTime).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
                    : ''
                }
                prefix={
                  <Box style={{
                    width: 4, alignSelf: 'stretch', minHeight: 48,
                    background: STATUS_BORDER[req.status] || COLORS.BORDER,
                    borderRadius: 4, marginRight: 4, flexShrink: 0,
                  }} />
                }
                suffix={<StatusBadge status={req.status} type="request" size="sm" />}
                onClick={() => navigate(`/requester/request/${req.id}`)}
              />
            ))}
          </List>
        )}
      </Box>

    </Page>
  );
}
