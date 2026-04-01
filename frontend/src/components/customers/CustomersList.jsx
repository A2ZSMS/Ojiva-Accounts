import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Table, Card, Button, Input, Select, Space, Tag, Badge,
  Statistic, Row, Col, Collapse, Switch, Popconfirm, message,
  Typography, InputNumber, DatePicker, Tooltip, Segmented,
} from 'antd';
import {
  SearchOutlined, FilterOutlined, PlusOutlined, ReloadOutlined,
  TeamOutlined, CheckCircleOutlined, WarningOutlined, StopOutlined,
  DollarOutlined, ClearOutlined, EyeOutlined, EditOutlined, DeleteOutlined,
  AppstoreOutlined, TableOutlined, DownloadOutlined, UserSwitchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../api';
import { useAuth } from '../../contexts/AuthContext';
import {
  ALL_SERVICES, ALL_STATUSES, ALL_BILLING,
  SERVICE_COLOR, STATUS_COLOR, inr,
} from '../../shared/constants';
import AddCustomerModal from './AddCustomerModal';
import EditCustomerModal from './EditCustomerModal';
import CustomerKanban from './CustomerKanban';

const { Text, Link: ALink } = Typography;
const { RangePicker } = DatePicker;
const { Panel } = Collapse;

export default function Customers() {
  const { can } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading]     = useState(false);
  const [salesReps, setSalesReps] = useState([]);
  const [showAdd, setShowAdd]     = useState(false);
  const [editCustomer, setEditCustomer] = useState(null);
  const [summary, setSummary]     = useState({});

  // View + selection state
  const [viewMode, setViewMode]       = useState('table');
  const [selectedIds, setSelectedIds] = useState([]);

  // Filter state
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatus]     = useState([]);
  const [serviceFilter, setService]   = useState([]);
  const [billingFilter, setBilling]   = useState([]);
  const [salesRepFilter, setSalesRep] = useState(undefined);
  const [balMin, setBalMin]           = useState('');
  const [balMax, setBalMax]           = useState('');
  const [dateRange, setDateRange]     = useState(null);
  const [lowBalOnly, setLowBalOnly]   = useState(false);

  const searchTimeout = useRef(null);

  const activeFilterCount = [
    statusFilter.length, serviceFilter.length, billingFilter.length,
    salesRepFilter, balMin, balMax, dateRange, lowBalOnly,
  ].filter(Boolean).length;

  const buildParams = useCallback(() => {
    const p = new URLSearchParams();
    if (search)               p.set('search', search);
    if (statusFilter.length)  p.set('status', statusFilter.join(','));
    if (serviceFilter.length) p.set('service', serviceFilter.join(','));
    if (billingFilter.length) p.set('billing_type', billingFilter.join(','));
    if (salesRepFilter)       p.set('sales_rep', salesRepFilter);
    if (balMin !== '')        p.set('balance_min', balMin);
    if (balMax !== '')        p.set('balance_max', balMax);
    if (dateRange?.[0])       p.set('created_from', dateRange[0].format('YYYY-MM-DD'));
    if (dateRange?.[1])       p.set('created_to',   dateRange[1].format('YYYY-MM-DD'));
    return p;
  }, [search, statusFilter, serviceFilter, billingFilter, salesRepFilter, balMin, balMax, dateRange]);

  const load = useCallback(() => {
    setLoading(true);
    api.get(`/customers?${buildParams()}`).then(r => {
      let data = r.data;
      if (lowBalOnly) data = data.filter(c => parseFloat(c.current_balance) < parseFloat(c.balance_threshold));
      setCustomers(data);
      // compute summary
      setSummary({
        total:    data.length,
        active:   data.filter(c => c.status === 'active').length,
        lowBal:   data.filter(c => parseFloat(c.current_balance) < parseFloat(c.balance_threshold)).length,
        totalWal: data.reduce((s, c) => s + parseFloat(c.current_balance || 0), 0),
      });
    }).finally(() => setLoading(false));
  }, [buildParams, lowBalOnly]);

  useEffect(() => { load(); }, [statusFilter, serviceFilter, billingFilter, salesRepFilter, balMin, balMax, dateRange, lowBalOnly]);

  useEffect(() => {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(load, 350);
  }, [search]);

  // Fetch sales reps — include admin, accounts_staff, support_staff roles
  useEffect(() => {
    api.get('/users').then(r => {
      const allowed = ['admin', 'accounts_staff', 'support_staff'];
      setSalesReps(r.data.filter(u => allowed.includes(u.role)));
    }).catch(() => {});
  }, []);

  const clearFilters = () => {
    setSearch(''); setStatus([]); setService([]); setBilling([]);
    setSalesRep(undefined); setBalMin(''); setBalMax(''); setDateRange(null); setLowBalOnly(false);
  };

  const handleDelete = async (id) => {
    try {
      await api.put('/customers/' + id, { status: 'suspended' });
      message.success('Customer deleted successfully');
      load();
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to delete customer');
    }
  };

  // ── Bulk handlers ─────────────────────────────────────────────────────────
  const handleBulkStatus = async (status) => {
    if (!status) return;
    await api.put('/customers/bulk', { ids: selectedIds, action: 'status', value: status });
    setSelectedIds([]); load();
  };

  const handleBulkAssignRep = async (repId) => {
    if (!repId) return;
    await api.put('/customers/bulk', { ids: selectedIds, action: 'assign_rep', value: repId });
    setSelectedIds([]); load();
  };

  const handleBulkExport = async () => {
    const res = await api.post('/customers/bulk', { ids: selectedIds, action: 'export' });
    const rows = res.data;
    const header = ['Customer ID','Company','Contact','Email','Mobile','Billing','Status','Balance','GSTIN','City','State','Services','Sales Rep','Created'].join(',');
    const csv = [header, ...rows.map(r =>
      [r.customer_id,r.company_name,r.contact_person||'',r.email||'',r.mobile||'',r.billing_type,r.status,r.current_balance,r.gstin||'',r.city||'',r.state||'',(r.services||[]).join(';'),r.sales_rep_name||'',new Date(r.created_at).toLocaleDateString('en-IN')]
      .map(v => `"${String(v||'').replace(/"/g,'""')}"`).join(',')
    )].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'customers.csv'; a.click();
    URL.revokeObjectURL(url);
  };
  // ─────────────────────────────────────────────────────────────────────────

  const columns = [
    {
      title: 'Customer', key: 'customer',
      render: (_, c) => (
        <div>
          <Link to={`/customers/${c.id}`}>
            <Text strong style={{ color: '#0d9488', fontSize: 13 }}>{c.company_name}</Text>
          </Link>
          <br />
          <Text type="secondary" style={{ fontSize: 11, fontFamily: 'monospace' }}>{c.customer_id}</Text>
        </div>
      ),
      sorter: (a, b) => a.company_name.localeCompare(b.company_name),
    },
    {
      title: 'Services', key: 'services', width: 200,
      render: (_, c) => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          {(c.services || []).map(s => <Tag key={s} color={SERVICE_COLOR[s] || 'default'} style={{ marginRight: 0, fontSize: 10 }}>{s}</Tag>)}
        </div>
      ),
    },
    {
      title: 'Balance', dataIndex: 'current_balance', key: 'balance', align: 'right',
      render: (v, c) => (
        <div>
          <Text strong style={{ color: parseFloat(v) < parseFloat(c.balance_threshold) ? '#ef4444' : '#0d9488' }}>
            {inr(v)}
          </Text>
          {parseFloat(v) < parseFloat(c.balance_threshold) && (
            <><br /><Tag color="red" style={{ fontSize: 9, marginRight: 0 }}>Low</Tag></>
          )}
        </div>
      ),
      sorter: (a, b) => parseFloat(a.current_balance) - parseFloat(b.current_balance),
    },
    {
      title: 'Health', dataIndex: 'health_score', key: 'health', width: 90,
      render: v => {
        const color = v >= 70 ? '#10b981' : v >= 40 ? '#f59e0b' : '#ef4444';
        const label = v >= 70 ? 'Good'    : v >= 40 ? 'Fair'    : 'Risk';
        return (
          <Tooltip title={`Score: ${v}/100`}>
            <Tag style={{ color: '#fff', background: color, border: 'none', fontWeight: 600, fontSize: 11 }}>
              {label}
            </Tag>
          </Tooltip>
        );
      },
      sorter: (a, b) => (a.health_score || 0) - (b.health_score || 0),
    },
    {
      title: 'Billing', dataIndex: 'billing_type', key: 'billing',
      render: v => <Tag>{v || '—'}</Tag>,
      filters: ALL_BILLING.map(b => ({ text: b, value: b })),
      onFilter: (v, r) => r.billing_type === v,
    },
    {
      title: 'Status', dataIndex: 'status', key: 'status',
      render: v => <Badge status={STATUS_COLOR[v] || 'default'} text={<Text style={{ textTransform: 'capitalize', fontSize: 12 }}>{v}</Text>} />,
      sorter: (a, b) => a.status.localeCompare(b.status),
    },
    {
      title: 'Sales Rep', dataIndex: 'sales_rep_name', key: 'sales_rep',
      render: v => v || <Text type="secondary">—</Text>,
      filters: salesReps.map(u => ({ text: u.name, value: u.name })),
      onFilter: (v, r) => r.sales_rep_name === v,
    },
    {
      title: 'Created', dataIndex: 'created_at', key: 'created',
      render: v => <Text type="secondary" style={{ fontSize: 11 }}>{new Date(v).toLocaleDateString('en-IN')}</Text>,
      sorter: (a, b) => new Date(a.created_at) - new Date(b.created_at),
    },
    {
      title: '', key: 'action', width: 140,
      render: (_, c) => (
        <Space size={4}>
          <Tooltip title="View">
            <Link to={`/customers/${c.id}`}>
              <Button type="text" icon={<EyeOutlined />} size="small" style={{ color: '#0d9488' }} />
            </Link>
          </Tooltip>
          <Tooltip title="Edit">
            <Button type="text" icon={<EditOutlined />} size="small" style={{ color: '#0d9488' }} onClick={() => setEditCustomer(c)} />
          </Tooltip>
          <Popconfirm
            title="Are you sure you want to delete this customer?"
            onConfirm={() => handleDelete(c.id)}
            okText="Yes"
            cancelText="No"
          >
            <Tooltip title="Delete">
              <Button type="text" icon={<DeleteOutlined />} size="small" danger />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Summary cards */}
      <Row gutter={[12, 12]}>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
            <Statistic title="Total Customers" value={summary.total || 0} prefix={<TeamOutlined />} valueStyle={{ color: '#0d9488' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
            <Statistic title="Active" value={summary.active || 0} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#10b981' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
            <Statistic title="Low Balance" value={summary.lowBal || 0} prefix={<WarningOutlined />} valueStyle={{ color: '#ef4444' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
            <Statistic title="Total Wallet" value={inr(summary.totalWal)} prefix={<DollarOutlined />} valueStyle={{ color: '#3b82f6', fontSize: 18 }} />
          </Card>
        </Col>
      </Row>

      {/* Filter panel */}
      <Card
        bordered={false}
        style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}
        bodyStyle={{ padding: '12px 16px' }}
      >
        {/* Quick filters row */}
        <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
          <Space wrap>
            <Input.Search
              placeholder="Search company, ID, email, mobile…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onSearch={load}
              allowClear
              style={{ width: 260 }}
            />
            <Select
              mode="multiple"
              placeholder="Status"
              value={statusFilter}
              onChange={setStatus}
              style={{ minWidth: 180 }}
              maxTagCount={2}
              options={ALL_STATUSES.map(s => ({ value: s, label: <Badge status={STATUS_COLOR[s]} text={s} /> }))}
            />
            <Select
              mode="multiple"
              placeholder="Services"
              value={serviceFilter}
              onChange={setService}
              style={{ minWidth: 200 }}
              maxTagCount={2}
              options={ALL_SERVICES.map(s => ({ value: s, label: <Tag color={SERVICE_COLOR[s]} style={{ marginRight: 0 }}>{s}</Tag> }))}
            />
          </Space>
          <Space>
            {activeFilterCount > 0 && (
              <Badge count={activeFilterCount} size="small">
                <Button icon={<ClearOutlined />} onClick={clearFilters} size="small">Clear Filters</Button>
              </Badge>
            )}
            <Segmented
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'table',  icon: <TableOutlined /> },
                { value: 'kanban', icon: <AppstoreOutlined /> },
              ]}
            />
            <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
            {can('admin', 'accounts_staff') && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setShowAdd(true)}>Add Customer</Button>
            )}
          </Space>
        </Space>

        {/* Advanced filters */}
        <Collapse ghost style={{ marginTop: 4 }}>
          <Panel
            header={
              <Space>
                <FilterOutlined />
                <Text style={{ fontSize: 12 }}>Advanced Filters</Text>
                {activeFilterCount > 0 && <Tag color="blue" style={{ fontSize: 10 }}>{activeFilterCount} active</Tag>}
              </Space>
            }
            key="1"
          >
            <Row gutter={[12, 12]} style={{ marginTop: 4 }}>
              <Col xs={24} sm={12} md={8}>
                <div>
                  <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Billing Type</Text>
                  <Select
                    mode="multiple"
                    placeholder="Any billing type"
                    value={billingFilter}
                    onChange={setBilling}
                    style={{ width: '100%', marginTop: 4 }}
                    options={ALL_BILLING.map(b => ({ value: b, label: b.charAt(0).toUpperCase() + b.slice(1) }))}
                  />
                </div>
              </Col>
              {can('admin') && (
                <Col xs={24} sm={12} md={8}>
                  <div>
                    <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Sales Rep</Text>
                    <Select
                      allowClear
                      placeholder="Any sales rep"
                      value={salesRepFilter}
                      onChange={setSalesRep}
                      style={{ width: '100%', marginTop: 4 }}
                      options={salesReps.map(u => ({ value: u.id, label: u.name }))}
                    />
                  </div>
                </Col>
              )}
              <Col xs={24} sm={12} md={8}>
                <div>
                  <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Balance Range (₹)</Text>
                  <Space style={{ marginTop: 4, width: '100%' }}>
                    <InputNumber
                      placeholder="Min"
                      value={balMin === '' ? null : balMin}
                      onChange={v => setBalMin(v === null ? '' : v)}
                      style={{ width: '100%' }}
                      formatter={v => v ? `₹ ${v}` : ''}
                      parser={v => v?.replace('₹ ', '')}
                    />
                    <Text>–</Text>
                    <InputNumber
                      placeholder="Max"
                      value={balMax === '' ? null : balMax}
                      onChange={v => setBalMax(v === null ? '' : v)}
                      style={{ width: '100%' }}
                      formatter={v => v ? `₹ ${v}` : ''}
                      parser={v => v?.replace('₹ ', '')}
                    />
                  </Space>
                </div>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <div>
                  <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Created Date Range</Text>
                  <RangePicker
                    value={dateRange}
                    onChange={setDateRange}
                    format="DD MMM YYYY"
                    style={{ width: '100%', marginTop: 4 }}
                    presets={[
                      { label: 'Last 30 days', value: [dayjs().subtract(30,'d'), dayjs()] },
                      { label: 'This month',   value: [dayjs().startOf('month'), dayjs()] },
                      { label: 'This year',    value: [dayjs().startOf('year'), dayjs()] },
                    ]}
                  />
                </div>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <div>
                  <Text style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Low Balance Only</Text>
                  <div style={{ marginTop: 8 }}>
                    <Switch
                      checked={lowBalOnly}
                      onChange={setLowBalOnly}
                      checkedChildren="Low Bal"
                      unCheckedChildren="All"
                    />
                  </div>
                </div>
              </Col>
              <Col xs={24} sm={12} md={8} style={{ display: 'flex', alignItems: 'flex-end' }}>
                <Button type="primary" onClick={load} block>Apply Filters</Button>
              </Col>
            </Row>
          </Panel>
        </Collapse>
      </Card>

      {/* Bulk action bar */}
      {selectedIds.length > 0 && (
        <div style={{ background: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: 8, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Text style={{ color: '#0d9488', fontWeight: 600 }}>{selectedIds.length} selected</Text>
          <Select
            placeholder="Change Status"
            size="small"
            style={{ width: 150 }}
            allowClear
            onChange={v => handleBulkStatus(v)}
            options={['active','inactive','suspended','onboarding'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))}
          />
          <Select
            placeholder="Assign Rep"
            size="small"
            style={{ width: 160 }}
            allowClear
            onChange={v => handleBulkAssignRep(v)}
            options={(salesReps || []).map(u => ({ value: u.id, label: u.name }))}
          />
          <Button size="small" icon={<DownloadOutlined />} onClick={handleBulkExport}>Export CSV</Button>
          <Button size="small" onClick={() => setSelectedIds([])}>Clear</Button>
        </div>
      )}

      {/* Table / Kanban */}
      {viewMode === 'kanban' ? (
        <CustomerKanban customers={customers} onReload={load} />
      ) : (
        <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }} bodyStyle={{ padding: 0 }}>
          <Table
            columns={columns}
            dataSource={customers}
            rowKey="id"
            loading={loading}
            size="middle"
            rowSelection={{
              selectedRowKeys: selectedIds,
              onChange: keys => setSelectedIds(keys),
            }}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              pageSizeOptions: ['10','20','50','100'],
              showTotal: (total, range) => `${range[0]}–${range[1]} of ${total} customers`,
            }}
            scroll={{ x: 900 }}
            rowClassName={r => parseFloat(r.current_balance) < parseFloat(r.balance_threshold) ? 'ant-table-row-danger' : ''}
          />
        </Card>
      )}

      {showAdd && (
        <AddCustomerModal
          salesReps={salesReps}
          onClose={() => { setShowAdd(false); load(); }}
        />
      )}

      {editCustomer && (
        <EditCustomerModal
          open={!!editCustomer}
          customer={editCustomer}
          onClose={() => { setEditCustomer(null); load(); }}
        />
      )}
    </div>
  );
}
