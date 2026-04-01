import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Table, Card, Button, Input, Select, Space, Tag, Badge,
  Progress, Statistic, Row, Col, Collapse, Typography,
  Switch, InputNumber,
} from 'antd';
import {
  SearchOutlined, FilterOutlined, ReloadOutlined, ClearOutlined,
  PlusOutlined, SwapOutlined, CheckCircleOutlined, WarningOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import api from '../../api';
import MigrationDetailModal from './MigrationDetailModal';
import AddMigrationModal from './AddMigrationModal';
import { STAGES, STAGE_COLOR, STAGE_ORDER, ALL_SERVICES } from './constants';

const { Text } = Typography;
const { Panel } = Collapse;

const nextStage = s => { const i = STAGE_ORDER.indexOf(s); return i < STAGE_ORDER.length - 1 ? STAGE_ORDER[i + 1] : s; };

export default function Migration() {
  const [records, setRecords]   = useState([]);
  const [vendors, setVendors]   = useState([]);
  const [users, setUsers]       = useState([]);
  const [loading, setLoading]   = useState(false);
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd]   = useState(false);

  // Filters
  const [search, setSearch]         = useState('');
  const [serviceFilter, setService] = useState([]);
  const [stageFilter, setStage]     = useState([]);
  const [vendorFilter, setVendor]   = useState(undefined);
  const [assignedTo, setAssigned]   = useState(undefined);
  const [stuckOnly, setStuckOnly]   = useState(false);
  const [stuckDays, setStuckDays]   = useState(14);

  const activeFilterCount = [serviceFilter.length, stageFilter.length, vendorFilter, assignedTo, stuckOnly].filter(Boolean).length;

  const buildParams = useCallback(() => {
    const p = new URLSearchParams();
    if (search)               p.set('search', search);
    if (serviceFilter.length) p.set('service_type', serviceFilter.join(','));
    if (stageFilter.length)   p.set('stage', stageFilter.join(','));
    if (vendorFilter)         p.set('vendor_id', vendorFilter);
    if (assignedTo)           p.set('assigned_to', assignedTo);
    if (stuckOnly)            p.set('stuck_days', stuckDays);
    return p;
  }, [search, serviceFilter, stageFilter, vendorFilter, assignedTo, stuckOnly, stuckDays]);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get(`/migration?${buildParams()}`),
      api.get('/vendors'),
    ]).then(([m, v]) => {
      setRecords(m.data);
      setVendors(v.data);
    }).finally(() => setLoading(false));
  }, [buildParams]);

  useEffect(() => { load(); }, [serviceFilter, stageFilter, vendorFilter, assignedTo, stuckOnly, stuckDays]);
  useEffect(() => { const t = setTimeout(load, 350); return () => clearTimeout(t); }, [search]);
  useEffect(() => { api.get('/users').then(r => setUsers(r.data)).catch(() => {}); }, []);

  const updateStage = async (id, stage) => { await api.put(`/migration/${id}`, { stage }); load(); };
  const clearFilters = () => {
    setSearch(''); setService([]); setStage([]); setVendor(undefined); setAssigned(undefined); setStuckOnly(false);
  };

  // Summary stats
  const summary = {
    total:    records.length,
    done:     records.filter(r => r.stage === 'migrated_active').length,
    inProg:   records.filter(r => r.stage !== 'migrated_active').length,
    stuck:    records.filter(r => r.days_since_start > stuckDays && r.stage !== 'migrated_active').length,
  };

  // Service progress cards (from all loaded records, not filtered by service)
  const svcProgress = ALL_SERVICES.map(svc => {
    const full = records.filter(r => r.service_type === svc);
    const done = full.filter(r => r.stage === 'migrated_active').length;
    const pct  = full.length ? Math.round((done / full.length) * 100) : 0;
    return { svc, total: full.length, done, pct };
  });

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
      render: v => <Tag color={{ SMS:'teal', RCS:'blue', WABA:'orange' }[v] || 'default'}>{v}</Tag>,
      filters: ALL_SERVICES.map(s => ({ text: s, value: s })),
      onFilter: (v, r) => r.service_type === v,
    },
    {
      title: 'Source Vendor', dataIndex: 'vendor_name', key: 'vendor',
      render: v => v || <Text type="secondary">—</Text>,
      filters: vendors.map(v => ({ text: v.name, value: v.name })),
      onFilter: (v, r) => r.vendor_name === v,
    },
    {
      title: 'Stage', dataIndex: 'stage', key: 'stage',
      render: v => <Badge status={STAGE_COLOR[v] || 'default'} text={<Text style={{ fontSize: 12 }}>{STAGES[v] || v}</Text>} />,
      filters: STAGE_ORDER.map(s => ({ text: STAGES[s], value: s })),
      onFilter: (v, r) => r.stage === v,
    },
    {
      title: 'Days', dataIndex: 'days_since_start', key: 'days',
      render: (v, r) => {
        const stuck = v > stuckDays && r.stage !== 'migrated_active';
        return <Tag color={stuck ? 'red' : v > 7 ? 'orange' : 'green'}>{v}d {stuck ? '⚠️' : ''}</Tag>;
      },
      sorter: (a, b) => a.days_since_start - b.days_since_start,
    },
    {
      title: 'Assigned To', dataIndex: 'assigned_to_name', key: 'assigned',
      render: v => v || <Text type="secondary">—</Text>,
    },
    {
      title: 'Action', key: 'action',
      render: (_, r) => (
        <Space size={4}>
          <Button size="small" type="text" style={{ color: '#0d9488' }} onClick={() => setSelected(r)}>Details</Button>
          {r.stage !== 'migrated_active' && (
            <Button
              size="small"
              icon={<ArrowRightOutlined />}
              onClick={() => updateStage(r.id, nextStage(r.stage))}
              style={{ color: '#10b981', borderColor: '#10b981' }}
            >
              Next
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Service progress cards */}
      <Row gutter={[12, 12]}>
        {svcProgress.map(({ svc, total, done, pct }) => (
          <Col key={svc} xs={24} sm={8}>
            <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text strong>{svc} Migration</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>{done}/{total}</Text>
              </div>
              <Progress percent={pct} strokeColor="#0d9488" size="small" />
            </Card>
          </Col>
        ))}
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title="Total" value={summary.total} prefix={<SwapOutlined />} valueStyle={{ color: '#0d9488' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title="Migrated" value={summary.done} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#10b981' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title="In Progress" value={summary.inProg} prefix={<SwapOutlined />} valueStyle={{ color: '#3b82f6' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}><Statistic title={`Stuck (>${stuckDays}d)`} value={summary.stuck} prefix={<WarningOutlined />} valueStyle={{ color: '#ef4444' }} /></Card></Col>
      </Row>

      {/* Filter panel */}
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
              placeholder="Service"
              value={serviceFilter}
              onChange={setService}
              style={{ minWidth: 160 }}
              maxTagCount={2}
              options={ALL_SERVICES.map(s => ({ value: s, label: s }))}
            />
            <Select
              mode="multiple"
              placeholder="Stage"
              value={stageFilter}
              onChange={setStage}
              style={{ minWidth: 180 }}
              maxTagCount={2}
              options={STAGE_ORDER.map(s => ({ value: s, label: <Badge status={STAGE_COLOR[s]} text={STAGES[s]} /> }))}
            />
          </Space>
          <Space>
            {activeFilterCount > 0 && <Button icon={<ClearOutlined />} onClick={clearFilters} size="small">Clear</Button>}
            <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setShowAdd(true)}>Add Migration</Button>
          </Space>
        </Space>

        <Collapse ghost style={{ marginTop: 4 }}>
          <Panel
            header={<Space><FilterOutlined /><Text style={{ fontSize: 12 }}>Advanced Filters</Text>{activeFilterCount > 0 && <Tag color="blue" style={{ fontSize: 10 }}>{activeFilterCount} active</Tag>}</Space>}
            key="1"
          >
            <Row gutter={[12, 12]} style={{ marginTop: 4 }}>
              <Col xs={24} sm={8}>
                <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Source Vendor</Text>
                <Select
                  allowClear
                  placeholder="Any vendor"
                  value={vendorFilter}
                  onChange={setVendor}
                  style={{ width: '100%', marginTop: 4 }}
                  options={vendors.map(v => ({ value: v.id, label: v.name }))}
                />
              </Col>
              <Col xs={24} sm={8}>
                <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Assigned To</Text>
                <Select
                  allowClear
                  placeholder="Any team member"
                  value={assignedTo}
                  onChange={setAssigned}
                  style={{ width: '100%', marginTop: 4 }}
                  options={users.map(u => ({ value: u.id, label: u.name }))}
                />
              </Col>
              <Col xs={24} sm={4}>
                <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Stuck Days</Text>
                <InputNumber value={stuckDays} onChange={v => setStuckDays(v || 14)} min={1} max={365} style={{ width: '100%', marginTop: 4 }} addonAfter="d" />
              </Col>
              <Col xs={24} sm={4}>
                <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Stuck Only</Text>
                <div style={{ marginTop: 8 }}>
                  <Switch checked={stuckOnly} onChange={setStuckOnly} checkedChildren={`>${stuckDays}d`} unCheckedChildren="All" />
                </div>
              </Col>
            </Row>
          </Panel>
        </Collapse>
      </Card>

      {/* Table */}
      <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }} bodyStyle={{ padding: 0 }}>
        <Table
          columns={columns}
          dataSource={records}
          rowKey="id"
          loading={loading}
          size="middle"
          pagination={{ pageSize: 20, showTotal: (t, r) => `${r[0]}–${r[1]} of ${t}` }}
          scroll={{ x: 900 }}
        />
      </Card>

      {selected && <MigrationDetailModal record={selected} onClose={() => { setSelected(null); load(); }} />}
      {showAdd   && <AddMigrationModal vendors={vendors} onClose={() => { setShowAdd(false); load(); }} />}
    </div>
  );
}
