import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Card, Badge, Button, Input, Select, Space, Tag,
  Statistic, Row, Col, Typography, DatePicker, Segmented,
  Tooltip, Empty, Spin,
} from 'antd';
import {
  BellOutlined, CheckOutlined, ReloadOutlined, ClearOutlined,
  WarningOutlined, FilterOutlined, SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../api';
import { timeAgo } from '../../shared/constants';

const { Text } = Typography;
const { RangePicker } = DatePicker;

const ALERT_TYPES = [
  'low_balance','new_customer','onboarding_stuck','migration_stuck',
  'customer_inactive','payment_due','payment_overdue','new_onboarding_request',
];

const TYPE_META = {
  low_balance:              { emoji: '⚠️', color: 'red',    label: 'Low Balance' },
  new_customer:             { emoji: '🎉', color: 'green',  label: 'New Customer' },
  onboarding_stuck:         { emoji: '🚧', color: 'orange', label: 'Onboarding Stuck' },
  migration_stuck:          { emoji: '🔄', color: 'orange', label: 'Migration Stuck' },
  customer_inactive:        { emoji: '😴', color: 'gray',   label: 'Customer Inactive' },
  payment_due:              { emoji: '💳', color: 'blue',   label: 'Payment Due' },
  payment_overdue:          { emoji: '🔴', color: 'red',    label: 'Payment Overdue' },
  new_onboarding_request:   { emoji: '📥', color: 'teal',   label: 'New Request' },
};

const BORDER_COLOR = {
  red: '#ef4444', green: '#10b981', orange: '#f59e0b',
  blue: '#3b82f6', gray: '#d1d5db', teal: '#0d9488',
};

export default function Alerts() {
  const [alerts, setAlerts]       = useState([]);
  const [loading, setLoading]     = useState(false);

  // Filters
  const [search, setSearch]       = useState('');
  const [typeFilter, setType]     = useState([]);
  const [readFilter, setRead]     = useState('all'); // 'all' | 'unread' | 'read'
  const [dateRange, setDateRange] = useState(null);

  const activeFilterCount = [typeFilter.length, readFilter !== 'all', dateRange].filter(Boolean).length;

  const buildParams = useCallback(() => {
    const p = new URLSearchParams();
    if (search)          p.set('search', search);
    if (typeFilter.length) p.set('type', typeFilter.join(','));
    if (readFilter === 'unread') p.set('is_read', 'false');
    if (readFilter === 'read')   p.set('is_read', 'true');
    if (dateRange?.[0])  p.set('date_from', dateRange[0].format('YYYY-MM-DD'));
    if (dateRange?.[1])  p.set('date_to',   dateRange[1].format('YYYY-MM-DD'));
    return p;
  }, [search, typeFilter, readFilter, dateRange]);

  const load = useCallback(() => {
    setLoading(true);
    api.get(`/alerts?${buildParams()}`).then(r => setAlerts(r.data)).finally(() => setLoading(false));
  }, [buildParams]);

  useEffect(() => { load(); }, [typeFilter, readFilter, dateRange]);
  useEffect(() => { const t = setTimeout(load, 350); return () => clearTimeout(t); }, [search]);

  const markRead = async id => {
    await api.put(`/alerts/${id}/read`);
    setAlerts(a => a.map(x => x.id === id ? { ...x, is_read: true } : x));
  };

  const markAllRead = async () => {
    await api.put('/alerts/mark-all-read');
    setAlerts(a => a.map(x => ({ ...x, is_read: true })));
  };

  const clearFilters = () => {
    setSearch(''); setType([]); setRead('all'); setDateRange(null);
  };

  const unreadCount  = alerts.filter(a => !a.is_read).length;
  const typeBreakdown = ALERT_TYPES.map(t => ({
    type: t,
    total:  alerts.filter(a => a.type === t).length,
    unread: alerts.filter(a => a.type === t && !a.is_read).length,
  })).filter(t => t.total > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Summary row */}
      <Row gutter={[12, 12]}>
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title="Total Alerts" value={alerts.length} prefix={<BellOutlined />} valueStyle={{ color: '#0d9488' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title="Unread" value={unreadCount} prefix={<WarningOutlined />} valueStyle={{ color: '#ef4444' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title="Read" value={alerts.length - unreadCount} prefix={<CheckOutlined />} valueStyle={{ color: '#10b981' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title="Read Rate" value={alerts.length ? Math.round((alerts.length - unreadCount) / alerts.length * 100) : 0} suffix="%" valueStyle={{ color: '#3b82f6' }} /></Card></Col>
      </Row>

      {/* Filter card */}
      <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }} bodyStyle={{ padding: '12px 16px' }}>
        <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
          <Space wrap>
            <Input.Search
              placeholder="Search message or customer…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onSearch={load}
              allowClear
              style={{ width: 240 }}
            />
            <Segmented
              value={readFilter}
              onChange={setRead}
              options={[
                { label: 'All', value: 'all' },
                { label: <Space><WarningOutlined />Unread{unreadCount > 0 && <Badge count={unreadCount} size="small" />}</Space>, value: 'unread' },
                { label: 'Read', value: 'read' },
              ]}
            />
            <Select
              mode="multiple"
              placeholder="Alert Type"
              value={typeFilter}
              onChange={setType}
              style={{ minWidth: 200 }}
              maxTagCount={2}
              options={ALERT_TYPES.map(t => ({
                value: t,
                label: <Space size={4}><span>{TYPE_META[t]?.emoji}</span><span>{TYPE_META[t]?.label || t}</span></Space>,
              }))}
            />
          </Space>
          <Space>
            {activeFilterCount > 0 && (
              <Badge count={activeFilterCount} size="small">
                <Button icon={<ClearOutlined />} onClick={clearFilters} size="small">Clear</Button>
              </Badge>
            )}
            {unreadCount > 0 && (
              <Button onClick={markAllRead} style={{ color: '#0d9488', borderColor: '#0d9488' }}>
                <CheckOutlined /> Mark All Read
              </Button>
            )}
            <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
          </Space>
        </Space>

        {/* Date range filter */}
        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Date Range:</Text>
          <RangePicker
            value={dateRange}
            onChange={setDateRange}
            format="DD MMM YYYY"
            allowClear
            size="small"
            style={{ borderRadius: 8 }}
            presets={[
              { label: 'Today',     value: [dayjs(), dayjs()] },
              { label: 'Last 7d',   value: [dayjs().subtract(7,'d'), dayjs()] },
              { label: 'Last 30d',  value: [dayjs().subtract(30,'d'), dayjs()] },
              { label: 'This month',value: [dayjs().startOf('month'), dayjs()] },
            ]}
          />
          {/* Type breakdown pills */}
          <Space wrap size={4}>
            {typeBreakdown.map(t => (
              <Tooltip key={t.type} title={`${t.total} total, ${t.unread} unread`}>
                <Tag
                  color={TYPE_META[t.type]?.color === 'teal' ? 'cyan' : TYPE_META[t.type]?.color || 'default'}
                  style={{ cursor: 'pointer', fontSize: 10 }}
                  onClick={() => setType(prev => prev.includes(t.type) ? prev.filter(x => x !== t.type) : [...prev, t.type])}
                  className={typeFilter.includes(t.type) ? 'ant-tag-checkable-checked' : ''}
                >
                  {TYPE_META[t.type]?.emoji} {TYPE_META[t.type]?.label} · {t.total}
                  {t.unread > 0 && <Badge count={t.unread} size="small" style={{ marginLeft: 4, backgroundColor: '#ef4444' }} />}
                </Tag>
              </Tooltip>
            ))}
          </Space>
        </div>
      </Card>

      {/* Alert list */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}><Spin size="large" /></div>
      ) : alerts.length === 0 ? (
        <Card bordered={false}>
          <Empty description="No alerts match your filters" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {alerts.map(a => {
            const meta = TYPE_META[a.type] || { emoji: '🔔', color: 'gray', label: a.type };
            const borderColor = BORDER_COLOR[meta.color] || '#d1d5db';
            return (
              <Card
                key={a.id}
                bordered={false}
                bodyStyle={{ padding: '12px 16px' }}
                style={{
                  boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
                  borderLeft: `4px solid ${borderColor}`,
                  background: a.is_read ? '#fff' : '#f0fdfa',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <span style={{ fontSize: 22, flexShrink: 0, marginTop: 2 }}>{meta.emoji}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2, flexWrap: 'wrap' }}>
                          <Tag color={meta.color === 'teal' ? 'cyan' : meta.color} style={{ fontSize: 10, marginRight: 0 }}>{meta.label}</Tag>
                          {!a.is_read && <Badge status="error" text={<Text style={{ fontSize: 10, color: '#ef4444' }}>Unread</Text>} />}
                          {a.company_name && (
                            <Text type="secondary" style={{ fontSize: 11 }}>· {a.company_name}</Text>
                          )}
                        </div>
                        <Text
                          style={{ fontSize: 13, fontWeight: a.is_read ? 400 : 600, color: a.is_read ? '#6b7280' : '#111827' }}
                        >
                          {a.message}
                        </Text>
                      </div>
                      <Space direction="vertical" align="end" size={4} style={{ flexShrink: 0 }}>
                        <Text type="secondary" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>{timeAgo(a.created_at)}</Text>
                        {!a.is_read && (
                          <Button
                            size="small"
                            type="text"
                            icon={<CheckOutlined />}
                            onClick={() => markRead(a.id)}
                            style={{ color: '#0d9488', fontSize: 11, padding: '0 6px', height: 22 }}
                          >
                            Mark Read
                          </Button>
                        )}
                      </Space>
                    </div>
                    {a.customer_id && (
                      <div style={{ marginTop: 6 }}>
                        <Link to={`/customers/${a.customer_id}`}>
                          <Text style={{ fontSize: 11, color: '#0d9488' }}>View customer →</Text>
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
