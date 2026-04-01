import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Card, Row, Col, Statistic, Progress, Tag, Badge, Typography,
  Space, Spin,
} from 'antd';
import {
  TeamOutlined, CheckCircleOutlined, ClockCircleOutlined, CalendarOutlined,
  WalletOutlined, WarningOutlined, FileTextOutlined, DollarOutlined,
  RocketOutlined, SwapOutlined, BellOutlined, ArrowRightOutlined,
} from '@ant-design/icons';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import api from '../../api';
import { useAuth } from '../../contexts/AuthContext';
import { timeAgo } from '../../shared/constants';

const { Text, Title } = Typography;

const SERVICE_COLORS = {
  SMS: '#0d9488', RCS: '#6366f1', WABA: '#f59e0b',
  Voice: '#3b82f6', Chatbot: '#8b5cf6', AI_Agent: '#ec4899',
};
const STAGE_COLORS = {
  documents_requested: '#94a3b8', documents_received: '#60a5fa',
  submitted: '#fbbf24', approved: '#a78bfa',
  account_created: '#34d399', trained: '#fb923c',
};
const ONBOARDING_STAGE_LABELS = {
  documents_requested: 'Docs Requested', documents_received: 'Docs Received',
  submitted: 'Submitted', approved: 'Approved',
  account_created: 'Account Created', trained: 'Trained',
};

const ALERT_ICONS = {
  low_balance: '⚠️', new_customer: '🎉', onboarding_stuck: '🚧',
  payment_due: '💳', payment_overdue: '🔴', new_onboarding_request: '📥',
  customer_inactive: '😴', migration_stuck: '🔄',
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

const cardStyle = { boxShadow: '0 1px 4px rgba(0,0,0,0.07)', borderRadius: 12 };

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(r => setStats(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const isFinance = ['admin', 'accounts_staff'].includes(user?.role);
  const canMigrate = ['admin', 'support_staff', 'accounts_staff'].includes(user?.role);

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '80px 0' }}>
      <Spin size="large" tip="Loading dashboard…" />
    </div>
  );

  if (!stats) return (
    <Card bordered={false} style={{ ...cardStyle, textAlign: 'center', padding: 40 }}>
      <Text type="danger">Failed to load dashboard data.</Text>
    </Card>
  );

  const { customers, financial, new_customers, services, onboarding, migration, alerts } = stats;
  const serviceData = services.map(s => ({ name: s.service_type, count: parseInt(s.count) }));
  const onboardingData = onboarding.map(o => ({
    name: ONBOARDING_STAGE_LABELS[o.stage] || o.stage,
    value: parseInt(o.count),
    fill: STAGE_COLORS[o.stage] || '#94a3b8',
  }));
  const maxOB = Math.max(...onboardingData.map(x => x.value), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Greeting */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <Title level={4} style={{ margin: 0, fontWeight: 700 }}>
            Good {getGreeting()}, {user?.name?.split(' ')[0]} 👋
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>Here's your operations overview for today.</Text>
        </div>
        <Tag icon={<CalendarOutlined />} color="default" style={{ fontSize: 12, padding: '4px 10px' }}>
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
        </Tag>
      </div>

      {/* Customer Stats */}
      <div>
        <Text style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Customers</Text>
        <Row gutter={[12, 12]} style={{ marginTop: 8 }}>
          <Col xs={12} sm={6}>
            <Link to="/customers">
              <Card bordered={false} style={{ ...cardStyle, cursor: 'pointer' }} hoverable>
                <Statistic title="Total Customers" value={customers.total} prefix={<TeamOutlined />} valueStyle={{ color: '#0d9488' }} />
              </Card>
            </Link>
          </Col>
          <Col xs={12} sm={6}>
            <Link to="/customers">
              <Card bordered={false} style={{ ...cardStyle, cursor: 'pointer' }} hoverable>
                <Statistic title="Active" value={customers.active} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#10b981' }} />
              </Card>
            </Link>
          </Col>
          <Col xs={12} sm={6}>
            <Link to="/customers">
              <Card bordered={false} style={{ ...cardStyle, cursor: 'pointer' }} hoverable>
                <Statistic title="Onboarding" value={customers.onboarding} prefix={<ClockCircleOutlined />} valueStyle={{ color: '#f59e0b' }} />
              </Card>
            </Link>
          </Col>
          <Col xs={12} sm={6}>
            <Card bordered={false} style={cardStyle}>
              <Statistic
                title="New This Month"
                value={new_customers.this_month}
                prefix={<CalendarOutlined />}
                valueStyle={{ color: '#3b82f6' }}
              />
              <Text type="secondary" style={{ fontSize: 11 }}>
                {new_customers.this_week} this week · {new_customers.today} today
              </Text>
            </Card>
          </Col>
        </Row>
      </div>

      {/* Financial Stats */}
      {isFinance && (
        <div>
          <Text style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Financial</Text>
          <Row gutter={[12, 12]} style={{ marginTop: 8 }}>
            <Col xs={12} sm={6}>
              <Link to="/financial">
                <Card bordered={false} style={{ ...cardStyle, cursor: 'pointer' }} hoverable>
                  <Statistic
                    title="Wallet Balance"
                    value={Number(financial.total_wallet_balance || 0)}
                    prefix={<WalletOutlined />}
                    formatter={v => `₹${Number(v).toLocaleString('en-IN')}`}
                    valueStyle={{ color: '#0d9488', fontSize: 20 }}
                  />
                </Card>
              </Link>
            </Col>
            <Col xs={12} sm={6}>
              <Link to="/financial">
                <Card bordered={false} style={{ ...cardStyle, cursor: 'pointer' }} hoverable>
                  <Statistic title="Low Balance" value={financial.low_balance_count} prefix={<WarningOutlined />} valueStyle={{ color: '#ef4444' }} />
                </Card>
              </Link>
            </Col>
            <Col xs={12} sm={6}>
              <Link to="/financial">
                <Card bordered={false} style={{ ...cardStyle, cursor: 'pointer' }} hoverable>
                  <Statistic
                    title="Pending Dues"
                    value={Number(financial.total_pending_dues || 0)}
                    prefix={<DollarOutlined />}
                    formatter={v => `₹${Number(v).toLocaleString('en-IN')}`}
                    valueStyle={{ color: '#f59e0b', fontSize: 20 }}
                  />
                </Card>
              </Link>
            </Col>
            <Col xs={12} sm={6}>
              <Link to="/financial">
                <Card bordered={false} style={{ ...cardStyle, cursor: 'pointer' }} hoverable>
                  <Statistic title="Overdue Invoices" value={financial.overdue_invoices} prefix={<FileTextOutlined />} valueStyle={{ color: '#ef4444' }} />
                </Card>
              </Link>
            </Col>
          </Row>
        </div>
      )}

      {/* Charts Row */}
      <Row gutter={[16, 16]}>
        {/* Service Breakdown - Bar Chart */}
        <Col xs={24} lg={12}>
          <Card
            bordered={false}
            style={cardStyle}
            title={<Space><RocketOutlined /><span style={{ fontSize: 13, fontWeight: 600 }}>Customers by Service</span></Space>}
            extra={<Link to="/customers" style={{ fontSize: 12, color: '#0d9488' }}>View all <ArrowRightOutlined /></Link>}
          >
            {serviceData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={serviceData} barSize={28} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }}
                      formatter={v => [v, 'Customers']}
                      cursor={{ fill: '#f3f4f6' }}
                    />
                    <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                      {serviceData.map(entry => <Cell key={entry.name} fill={SERVICE_COLORS[entry.name] || '#94a3b8'} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', marginTop: 8 }}>
                  {serviceData.map(s => (
                    <Space key={s.name} size={4}>
                      <span style={{ width: 10, height: 10, borderRadius: 2, background: SERVICE_COLORS[s.name] || '#94a3b8', display: 'inline-block' }} />
                      <Text type="secondary" style={{ fontSize: 11 }}>{s.name}</Text>
                    </Space>
                  ))}
                </div>
              </>
            ) : (
              <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Text type="secondary">No service data yet</Text>
              </div>
            )}
          </Card>
        </Col>

        {/* Onboarding Pipeline */}
        <Col xs={24} lg={12}>
          <Card
            bordered={false}
            style={cardStyle}
            title={<Space><ClockCircleOutlined /><span style={{ fontSize: 13, fontWeight: 600 }}>Onboarding Pipeline</span></Space>}
            extra={<Link to="/onboarding" style={{ fontSize: 12, color: '#0d9488' }}>View all <ArrowRightOutlined /></Link>}
          >
            {onboardingData.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 4 }}>
                {onboardingData.map(o => (
                  <div key={o.name} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Text type="secondary" style={{ fontSize: 12, width: 120, flexShrink: 0 }}>{o.name}</Text>
                    <Progress
                      percent={Math.round((o.value / maxOB) * 100)}
                      showInfo={false}
                      strokeColor={o.fill}
                      style={{ flex: 1, margin: 0 }}
                      size="small"
                    />
                    <Text strong style={{ fontSize: 12, width: 20, textAlign: 'right' }}>{o.value}</Text>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Text type="secondary">No active onboarding</Text>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Migration Progress */}
      {canMigrate && migration?.length > 0 && (
        <Card
          bordered={false}
          style={cardStyle}
          title={<Space><SwapOutlined /><span style={{ fontSize: 13, fontWeight: 600 }}>Migration Progress</span></Space>}
          extra={<Link to="/migration" style={{ fontSize: 12, color: '#0d9488' }}>View all <ArrowRightOutlined /></Link>}
        >
          <Row gutter={[12, 12]}>
            {migration.map(m => {
              const pct = m.total > 0 ? Math.round((m.done / m.total) * 100) : 0;
              const color = pct >= 75 ? '#0d9488' : pct >= 40 ? '#f59e0b' : '#f87171';
              return (
                <Col xs={24} sm={8} key={m.service_type}>
                  <Card
                    size="small"
                    bordered={false}
                    style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 10 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <Space size={6}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: SERVICE_COLORS[m.service_type] || '#94a3b8', display: 'inline-block' }} />
                        <Text strong style={{ fontSize: 13 }}>{m.service_type}</Text>
                      </Space>
                      <Text strong style={{ color, fontSize: 13 }}>{pct}%</Text>
                    </div>
                    <Progress percent={pct} showInfo={false} strokeColor={color} size="small" />
                    <Text type="secondary" style={{ fontSize: 11 }}>{m.done} of {m.total} migrated</Text>
                  </Card>
                </Col>
              );
            })}
          </Row>
        </Card>
      )}

      {/* Recent Alerts */}
      {alerts?.length > 0 && (
        <Card
          bordered={false}
          style={cardStyle}
          title={<Space><BellOutlined /><span style={{ fontSize: 13, fontWeight: 600 }}>Recent Alerts</span></Space>}
          extra={<Link to="/alerts" style={{ fontSize: 12, color: '#0d9488' }}>View all <ArrowRightOutlined /></Link>}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {alerts.map(a => (
              <div
                key={a.id}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: 12,
                  padding: '10px 12px', borderRadius: 10,
                  background: a.is_read ? '#f9fafb' : '#f0fdfa',
                  border: `1px solid ${a.is_read ? '#f3f4f6' : '#99f6e4'}`,
                }}
              >
                <span style={{ fontSize: 18, flexShrink: 0, marginTop: 1 }}>{ALERT_ICONS[a.type] || '🔔'}</span>
                <div style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: a.is_read ? 400 : 600 }}>{a.message}</Text>
                  {a.company_name && (
                    <Text style={{ fontSize: 11, color: '#0d9488', display: 'block' }}>{a.company_name}</Text>
                  )}
                  <Text type="secondary" style={{ fontSize: 11 }}>{timeAgo(a.created_at)}</Text>
                </div>
                {!a.is_read && <Badge dot />}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
