import React, { useEffect, useState } from 'react';
import {
  Row, Col, Card, Statistic, Progress, Table, Tag, Typography, Spin, Space,
} from 'antd';
import {
  CheckCircleOutlined, WarningOutlined, RocketOutlined, ClockCircleOutlined,
} from '@ant-design/icons';
import api from '../../api';

const { Text, Title } = Typography;

const STAGE_LABELS = {
  documents_requested: 'Docs Requested',
  documents_received:  'Docs Received',
  submitted:           'Submitted',
  approved:            'Approved',
  account_created:     'Account Created',
  trained:             'Trained',
  active:              'Active',
};

const STAGE_COLOR = {
  documents_requested: '#94a3b8',
  documents_received:  '#60a5fa',
  submitted:           '#fbbf24',
  approved:            '#a78bfa',
  account_created:     '#34d399',
  trained:             '#fb923c',
  active:              '#10b981',
};

const SERVICE_COLOR = {
  SMS:      '#0d9488',
  RCS:      '#6366f1',
  WABA:     '#f59e0b',
  Voice:    '#3b82f6',
  Chatbot:  '#8b5cf6',
  AI_Agent: '#ec4899',
};

export default function OnboardingAnalytics() {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get('/onboarding/analytics')
      .then(res => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!data) return null;

  const { funnel = [], stats = {}, byService = [], stuck = {} } = data;

  const maxCount = funnel.length > 0 ? Math.max(...funnel.map(f => Number(f.count) || 0), 1) : 1;

  const serviceColumns = [
    {
      title: 'Service',
      dataIndex: 'service_type',
      key: 'service',
      render: v => (
        <Tag
          style={{
            background: SERVICE_COLOR[v] || '#6b7280',
            color: '#fff',
            border: 'none',
            fontWeight: 600,
          }}
        >
          {v}
        </Tag>
      ),
    },
    {
      title: 'Total',
      dataIndex: 'total',
      key: 'total',
      render: v => <Text strong>{v}</Text>,
    },
    {
      title: 'Completed',
      dataIndex: 'completed',
      key: 'completed',
      render: v => <Text style={{ color: '#10b981' }}>{v}</Text>,
    },
    {
      title: 'Avg Days',
      dataIndex: 'avg_days_to_complete',
      key: 'avg_days',
      render: v => v != null ? <Text>{Number(v).toFixed(1)}d</Text> : <Text type="secondary">—</Text>,
    },
    {
      title: 'Completion %',
      key: 'completion_pct',
      render: (_, row) => {
        const pct = row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0;
        return (
          <div style={{ width: 100 }}>
            <Progress
              percent={pct}
              size="small"
              strokeColor="#0d9488"
              format={p => `${p}%`}
            />
          </div>
        );
      },
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Row 1 — 4 stat cards */}
      <Row gutter={[12, 12]}>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
            <Statistic
              title="Total Records"
              value={stats.total ?? 0}
              prefix={<RocketOutlined />}
              valueStyle={{ color: '#0d9488' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
            <Statistic
              title="Completed (Active)"
              value={stats.completed ?? 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#10b981' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
            <Statistic
              title="Completion Rate"
              value={stats.completion_rate ?? 0}
              suffix="%"
              precision={1}
              valueStyle={{ color: '#3b82f6' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
            <Statistic
              title="Avg Age"
              value={stats.avg_age_days != null ? Number(stats.avg_age_days).toFixed(1) : 0}
              suffix="days"
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#f59e0b' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Row 2 — stuck cards */}
      <Row gutter={[12, 12]}>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)', borderLeft: '3px solid #ef4444' }}>
            <Statistic
              title="Stuck > 7 days"
              value={stuck.stuck_7d ?? 0}
              prefix={<WarningOutlined />}
              valueStyle={{ color: '#ef4444' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)', borderLeft: '3px solid #b91c1c' }}>
            <Statistic
              title="Stuck > 14 days"
              value={stuck.stuck_14d ?? 0}
              prefix={<WarningOutlined />}
              valueStyle={{ color: '#b91c1c' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Stage Funnel */}
      <Card
        bordered={false}
        style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}
        bodyStyle={{ padding: '16px 20px' }}
      >
        <Title level={5} style={{ marginBottom: 16 }}>Stage Funnel</Title>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {funnel.map(item => {
            const label = STAGE_LABELS[item.stage] || item.stage;
            const stageColor = STAGE_COLOR[item.stage] || '#0d9488';
            const count = Number(item.count) || 0;
            const percent = Math.round((count / maxCount) * 100);
            const avgDays = item.avg_days_in_stage != null
              ? `avg ${Number(item.avg_days_in_stage).toFixed(1)}d`
              : null;

            return (
              <div key={item.stage} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Text style={{ width: 120, flexShrink: 0, fontSize: 12, color: '#374151' }}>
                  {label}
                </Text>
                <div style={{ flex: 1 }}>
                  <Progress
                    percent={percent}
                    strokeColor={stageColor}
                    showInfo={false}
                    size="small"
                    format={() => count}
                  />
                </div>
                <Text strong style={{ width: 24, textAlign: 'right', fontSize: 12, color: stageColor, flexShrink: 0 }}>
                  {count}
                </Text>
                {avgDays && (
                  <Text type="secondary" style={{ fontSize: 11, width: 70, flexShrink: 0 }}>
                    {avgDays}
                  </Text>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* By Service */}
      <Card
        bordered={false}
        style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}
        bodyStyle={{ padding: 0 }}
        title={<Title level={5} style={{ margin: 0 }}>By Service</Title>}
      >
        <Table
          columns={serviceColumns}
          dataSource={byService}
          rowKey="service_type"
          size="small"
          pagination={false}
          scroll={{ x: 500 }}
        />
      </Card>

    </div>
  );
}
