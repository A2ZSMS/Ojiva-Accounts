import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Table, Card, Button, Input, Select, Space, Tag, Badge,
  Progress, Statistic, Row, Col, Collapse, Typography,
  Switch, InputNumber, Tabs, Segmented,
} from 'antd';
import {
  SearchOutlined, FilterOutlined, ReloadOutlined, ClearOutlined,
  CheckCircleOutlined, ClockCircleOutlined, WarningOutlined,
  RocketOutlined, TeamOutlined, PlusOutlined, EditOutlined, UserSwitchOutlined,
  AppstoreOutlined, TableOutlined, BarChartOutlined,
} from '@ant-design/icons';
import api from '../../api';
import AddOnboardingModal from './AddOnboardingModal';
import OnboardingNotesPanel from './OnboardingNotesPanel';
import OnboardingKanban from './OnboardingKanban';
import OnboardingAnalytics from './OnboardingAnalytics';

const { Text, Link: ALink } = Typography;
const { Panel } = Collapse;

const STAGES      = ['documents_requested','documents_received','submitted','approved','account_created','trained','active'];
const STAGE_LABEL = { documents_requested:'Docs Requested', documents_received:'Docs Received', submitted:'Submitted', approved:'Approved', account_created:'Account Created', trained:'Trained', active:'Active' };
const STAGE_COLOR = { documents_requested:'default', documents_received:'processing', submitted:'warning', approved:'purple', account_created:'cyan', trained:'orange', active:'success' };
const ALL_SERVICES = ['SMS','RCS','WABA','Voice','Chatbot','AI_Agent'];

const SLA_DAYS = {
  documents_requested: 3,
  documents_received:  2,
  submitted:           5,
  approved:            3,
  account_created:     2,
  trained:             5,
  active:              null,
};

export default function Onboarding() {
  const [records, setRecords]   = useState([]);
  const [requests, setRequests] = useState([]);
  const [users, setUsers]       = useState([]);
  const [loading, setLoading]   = useState(false);
  const [activeTab, setActiveTab] = useState('tracker');
  const [showAddModal, setShowAddModal] = useState(false);
  const [customers, setCustomers] = useState([]);

  // View toggle + notes panel
  const [trackerView, setTrackerView] = useState('table');
  const [notesRecord, setNotesRecord] = useState(null);

  // Filters
  const [search, setSearch]         = useState('');
  const [stageFilter, setStage]     = useState([]);
  const [serviceFilter, setService] = useState([]);
  const [assignedTo, setAssigned]   = useState(undefined);
  const [stuckOnly, setStuckOnly]   = useState(false);
  const [stuckDays, setStuckDays]   = useState(7);

  const activeFilterCount = [stageFilter.length, serviceFilter.length, assignedTo, stuckOnly].filter(Boolean).length;

  const buildParams = useCallback(() => {
    const p = new URLSearchParams();
    if (search)              p.set('search', search);
    if (stageFilter.length)  p.set('stage', stageFilter.join(','));
    if (serviceFilter.length)p.set('service_type', serviceFilter.join(','));
    if (assignedTo)          p.set('assigned_to', assignedTo);
    if (stuckOnly)           p.set('stuck_days', stuckDays);
    return p;
  }, [search, stageFilter, serviceFilter, assignedTo, stuckOnly, stuckDays]);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get(`/onboarding?${buildParams()}`),
      api.get('/onboarding-requests'),
    ]).then(([ob, req]) => {
      setRecords(ob.data);
      setRequests(req.data);
    }).finally(() => setLoading(false));
  }, [buildParams]);

  useEffect(() => { load(); }, [stageFilter, serviceFilter, assignedTo, stuckOnly, stuckDays]);
  useEffect(() => { const t = setTimeout(load, 350); return () => clearTimeout(t); }, [search]);
  useEffect(() => {
    api.get('/users').then(r => setUsers(r.data)).catch(() => {});
    api.get('/customers').then(r => setCustomers(r.data)).catch(() => {});
  }, []);

  const updateStage = async (id, stage) => { await api.put(`/onboarding/${id}`, { stage }); load(); };
  const updateAssigned = async (id, assigned_to) => { await api.put(`/onboarding/${id}`, { assigned_to }); load(); };

  const clearFilters = () => {
    setSearch(''); setStage([]); setService([]); setAssigned(undefined); setStuckOnly(false);
  };

  const pendingCount = requests.filter(r => r.status === 'pending').length;

  // Summary
  const summary = {
    total:     records.length,
    active:    records.filter(r => r.stage === 'active').length,
    stuck:     records.filter(r => r.days_in_stage > stuckDays && r.stage !== 'active').length,
    completed: records.filter(r => r.stage === 'active').length,
  };

  const columns = [
    {
      title: 'Customer', key: 'customer',
      render: (_, r) => (
        <div>
          <Link to={`/customers/${r.customer_id}`}>
            <Text strong style={{ color: '#0d9488', fontSize: 13 }}>{r.company_name}</Text>
          </Link>
          <br />
          <Text type="secondary" style={{ fontSize: 11, fontFamily: 'monospace' }}>{r.cust_id}</Text>
        </div>
      ),
      sorter: (a, b) => a.company_name.localeCompare(b.company_name),
    },
    {
      title: 'Service', dataIndex: 'service_type', key: 'service',
      render: v => <Tag color="blue">{v}</Tag>,
      filters: ALL_SERVICES.map(s => ({ text: s, value: s })),
      onFilter: (v, r) => r.service_type === v,
    },
    {
      title: 'Stage', dataIndex: 'stage', key: 'stage',
      render: v => <Badge status={STAGE_COLOR[v] || 'default'} text={<Text style={{ fontSize: 12 }}>{STAGE_LABEL[v] || v}</Text>} />,
      filters: STAGES.map(s => ({ text: STAGE_LABEL[s], value: s })),
      onFilter: (v, r) => r.stage === v,
    },
    {
      title: 'Progress', key: 'progress',
      render: (_, r) => {
        const idx = STAGES.indexOf(r.stage);
        const pct = Math.round(((idx + 1) / STAGES.length) * 100);
        return (
          <div style={{ width: 100 }}>
            <Progress percent={pct} size="small" strokeColor="#0d9488" showInfo={false} />
            <Text style={{ fontSize: 10, color: '#6b7280' }}>{pct}%</Text>
          </div>
        );
      },
    },
    {
      title: 'Days', dataIndex: 'days_in_stage', key: 'days',
      render: (days, record) => {
        const sla = SLA_DAYS[record.stage];
        const slaColor = !sla ? '#10b981' : days > sla * 1.5 ? '#ef4444' : days > sla ? '#f59e0b' : '#10b981';
        const slaLabel = !sla ? '✓' : days > sla ? `${days}d ⚠` : `${days}d`;
        return (
          <Tag
            color={slaColor === '#ef4444' ? 'red' : slaColor === '#f59e0b' ? 'orange' : 'green'}
            style={{ fontSize: 11 }}
          >
            {slaLabel}
          </Tag>
        );
      },
      sorter: (a, b) => a.days_in_stage - b.days_in_stage,
    },
    {
      title: 'Assigned To', key: 'assigned',
      render: (_, r) => (
        <Select
          size="small"
          value={r.assigned_to || undefined}
          placeholder="Assign…"
          allowClear
          style={{ width: 130 }}
          onChange={val => updateAssigned(r.id, val || null)}
          options={users.filter(u => u.role !== 'sales_rep').map(u => ({ value: u.id, label: u.name }))}
        />
      ),
      filters: users.filter(u => u.role !== 'sales_rep').map(u => ({ text: u.name, value: u.name })),
      onFilter: (v, r) => r.assigned_to_name === v,
    },
    {
      title: 'Action', key: 'action',
      render: (_, r) => {
        const idx = STAGES.indexOf(r.stage);
        if (r.stage === 'active') return <Tag color="success">Completed</Tag>;
        return (
          <Select
            placeholder="Move to…"
            style={{ width: 140 }}
            size="small"
            onChange={val => val && updateStage(r.id, val)}
            value={undefined}
            options={STAGES.slice(idx + 1).map(s => ({ value: s, label: STAGE_LABEL[s] }))}
          />
        );
      },
    },
  ];

  const reqColumns = [
    { title: 'Company', dataIndex: 'company_name', key: 'company', render: v => <Text strong>{v}</Text> },
    { title: 'Contact', dataIndex: 'contact_person', key: 'contact', render: v => v || '—' },
    { title: 'Mobile', dataIndex: 'mobile', key: 'mobile', render: v => v || '—' },
    {
      title: 'Services', dataIndex: 'services_interested', key: 'services',
      render: v => (v || []).map(s => <Tag key={s} color="teal" style={{ marginRight: 3 }}>{s}</Tag>),
    },
    { title: 'Submitted By', dataIndex: 'submitted_by_name', key: 'by' },
    {
      title: 'Status', dataIndex: 'status', key: 'status',
      render: v => <Badge status={{ pending:'warning', processing:'processing', completed:'success', rejected:'error' }[v] || 'default'} text={v} />,
    },
    {
      title: 'Action', key: 'action',
      render: (_, r) => r.status === 'pending' ? (
        <Space size={4}>
          <Button size="small" type="primary" ghost onClick={() => api.put(`/onboarding-requests/${r.id}/status`, { status:'processing' }).then(load)}>Process</Button>
          <Button size="small" style={{ color: '#10b981', borderColor: '#10b981' }} onClick={() => api.put(`/onboarding-requests/${r.id}/status`, { status:'completed' }).then(load)}>Done</Button>
        </Space>
      ) : null,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Summary */}
      <Row gutter={[12, 12]}>
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title="Total Records" value={summary.total} prefix={<RocketOutlined />} valueStyle={{ color: '#0d9488' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title="Activated" value={summary.active} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#10b981' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title={`Stuck (>${stuckDays}d)`} value={summary.stuck} prefix={<WarningOutlined />} valueStyle={{ color: '#ef4444' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title="New Requests" value={pendingCount} prefix={<TeamOutlined />} valueStyle={{ color: '#f59e0b' }} /></Card></Col>
      </Row>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        type="card"
        items={[
          {
            key: 'tracker',
            label: 'Onboarding Tracker',
            children: (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Filter bar */}
                <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }} bodyStyle={{ padding: '12px 16px' }}>
                  <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
                    <Space wrap>
                      <Input.Search
                        placeholder="Search customer…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        onSearch={load}
                        allowClear
                        style={{ width: 220 }}
                      />
                      <Select
                        mode="multiple"
                        placeholder="Stage"
                        value={stageFilter}
                        onChange={setStage}
                        style={{ minWidth: 200 }}
                        maxTagCount={2}
                        options={STAGES.map(s => ({ value: s, label: <Badge status={STAGE_COLOR[s]} text={STAGE_LABEL[s]} /> }))}
                      />
                      <Select
                        mode="multiple"
                        placeholder="Service"
                        value={serviceFilter}
                        onChange={setService}
                        style={{ minWidth: 160 }}
                        maxTagCount={2}
                        options={ALL_SERVICES.map(s => ({ value: s, label: s }))}
                      />
                    </Space>
                    <Space>
                      {/* View toggle */}
                      <Segmented
                        value={trackerView}
                        onChange={setTrackerView}
                        options={[
                          { value: 'table', icon: <TableOutlined /> },
                          { value: 'kanban', icon: <AppstoreOutlined /> },
                        ]}
                      />
                      {activeFilterCount > 0 && <Button icon={<ClearOutlined />} onClick={clearFilters} size="small">Clear</Button>}
                      <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
                      <Button type="primary" icon={<PlusOutlined />} onClick={() => setShowAddModal(true)} style={{ background: '#0d9488', borderColor: '#0d9488' }}>Add Record</Button>
                    </Space>
                  </Space>

                  <Collapse ghost style={{ marginTop: 4 }}>
                    <Panel
                      header={<Space><FilterOutlined /><Text style={{ fontSize: 12 }}>Advanced Filters</Text>{activeFilterCount > 0 && <Tag color="blue" style={{ fontSize: 10 }}>{activeFilterCount} active</Tag>}</Space>}
                      key="1"
                    >
                      <Row gutter={[12, 12]} style={{ marginTop: 4 }}>
                        <Col xs={24} sm={8}>
                          <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Assigned To</Text>
                          <Select
                            allowClear
                            placeholder="Any team member"
                            value={assignedTo}
                            onChange={setAssigned}
                            style={{ width: '100%', marginTop: 4 }}
                            options={users.filter(u => u.role !== 'sales_rep').map(u => ({ value: u.id, label: u.name }))}
                          />
                        </Col>
                        <Col xs={24} sm={8}>
                          <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Stuck Threshold (days)</Text>
                          <InputNumber
                            value={stuckDays}
                            onChange={v => setStuckDays(v || 7)}
                            min={1} max={365}
                            style={{ width: '100%', marginTop: 4 }}
                            addonAfter="days"
                          />
                        </Col>
                        <Col xs={24} sm={8}>
                          <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Show Stuck Only</Text>
                          <div style={{ marginTop: 8 }}>
                            <Switch
                              checked={stuckOnly}
                              onChange={setStuckOnly}
                              checkedChildren={`>${stuckDays}d`}
                              unCheckedChildren="All"
                            />
                          </div>
                        </Col>
                      </Row>
                    </Panel>
                  </Collapse>
                </Card>

                {/* Table or Kanban view */}
                {trackerView === 'kanban' ? (
                  <OnboardingKanban records={records} users={users} onReload={load} />
                ) : (
                  <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }} bodyStyle={{ padding: 0 }}>
                    <Table
                      columns={columns}
                      dataSource={records}
                      rowKey="id"
                      loading={loading}
                      size="middle"
                      pagination={{ pageSize: 20, showTotal: (t, r) => `${r[0]}–${r[1]} of ${t}` }}
                      scroll={{ x: 900 }}
                      onRow={r => ({
                        onClick: () => setNotesRecord(r),
                        style: { cursor: 'pointer' },
                      })}
                    />
                  </Card>
                )}

                {/* Notes panel */}
                <OnboardingNotesPanel
                  record={notesRecord}
                  onClose={() => setNotesRecord(null)}
                />
              </div>
            ),
          },
          {
            key: 'requests',
            label: (
              <Space>
                New Requests
                {pendingCount > 0 && <Badge count={pendingCount} size="small" />}
              </Space>
            ),
            children: (
              <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }} bodyStyle={{ padding: 0 }}>
                <Table
                  columns={reqColumns}
                  dataSource={requests}
                  rowKey="id"
                  loading={loading}
                  size="middle"
                  pagination={{ pageSize: 20 }}
                  scroll={{ x: 800 }}
                />
              </Card>
            ),
          },
          {
            key: 'analytics',
            label: (
              <Space size={6}>
                <BarChartOutlined />
                Analytics
              </Space>
            ),
            children: <OnboardingAnalytics />,
          },
        ]}
      />

      <AddOnboardingModal
        open={showAddModal}
        customers={customers}
        users={users}
        onClose={() => { setShowAddModal(false); load(); }}
      />
    </div>
  );
}
