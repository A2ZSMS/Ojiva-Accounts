import React, { useEffect, useState, useCallback, useRef } from 'react';
import api from '../../api';
import InvoiceTemplate from '../financial/InvoiceTemplate';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import {
  Table, Card, Modal, Form, Input, Select, InputNumber, DatePicker,
  Button, Space, Typography, Tag, Badge, Statistic, Tabs, Alert,
  Divider, Row, Col, Empty, Spin, Descriptions, List
} from 'antd';
import {
  PrinterOutlined, PlusOutlined, EyeOutlined, DownloadOutlined,
  MailOutlined, SwapOutlined, CheckCircleOutlined, WarningOutlined,
  BookOutlined, BarChartOutlined, BankOutlined, FileTextOutlined,
  DashboardOutlined, UnorderedListOutlined, ReadOutlined,
  LineChartOutlined, FileDoneOutlined, LoadingOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Option, OptGroup } = Select;

/* ─── helpers ─── */
const fmt = (x) => Number(x || 0).toLocaleString('en-IN');
const fmtINR = (x) => `₹${fmt(x)}`;
const today = () => new Date().toISOString().slice(0, 10);
const fyStart = () => {
  const d = new Date();
  // April 1 is day 0 of new FY — default to previous FY on April 1 itself so the completed year is visible
  const yr = d.getMonth() > 3 || (d.getMonth() === 3 && d.getDate() > 1)
    ? d.getFullYear()
    : d.getFullYear() - 1;
  return `${yr}-04-01`;
};

const fyEnd = () => {
  const d = new Date();
  const yr = d.getMonth() > 3 || (d.getMonth() === 3 && d.getDate() > 1)
    ? d.getFullYear() + 1
    : d.getFullYear();
  return `${yr}-03-31`;
};

const ACCOUNT_TYPES = ['asset', 'liability', 'equity', 'revenue', 'expense'];
const SERVICE_TYPES = ['SMS', 'RCS', 'WABA', 'Voice', 'Setup', 'Other'];

const TYPE_COLOR = {
  asset: 'blue',
  liability: 'orange',
  equity: 'purple',
  revenue: 'green',
  expense: 'red',
};

const STATUS_COLOR = {
  draft: 'default',
  posted: 'success',
  reversed: 'error',
  approved: 'success',
  pending: 'warning',
  paid: 'success',
  overdue: 'error',
  cancelled: 'default',
  reconciled: 'cyan',
  unreconciled: 'warning',
};

const BRAND = '#0d9488';

const brandBtn = {
  backgroundColor: BRAND,
  borderColor: BRAND,
  color: '#fff',
};

/* ─── shared components ─── */
function StatusTag({ status }) {
  const color = STATUS_COLOR[status?.toLowerCase()] || 'default';
  return <Tag color={color} style={{ textTransform: 'capitalize' }}>{status}</Tag>;
}

function TypeTag({ type }) {
  return <Tag color={TYPE_COLOR[type] || 'default'} style={{ textTransform: 'capitalize' }}>{type}</Tag>;
}

function PrintBtn() {
  return (
    <Button icon={<PrinterOutlined />} onClick={() => window.print()} className="no-print">
      Print
    </Button>
  );
}

/* ═══════════════════════════════════════════════
   Tab 0 — Overview
   ═══════════════════════════════════════════════ */
function AccountingOverview({ onTabChange }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const from = fyStart();
  const to = fyEnd();

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get('/accounting/trial-balance', { params: { from, to } }),
      api.get('/accounting/profit-loss', { params: { from, to } }),
      api.get('/accounting/balance-sheet', { params: { as_of: to } }),
      api.get('/accounting/sales-report', { params: { from, to } }),
    ]).then(([tb, pl, bs, sr]) => {
      setData({ tb: tb.data, pl: pl.data, bs: bs.data, sr: sr.data });
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign: 'center', padding: '64px 0' }}><Spin size="large" /></div>;
  if (!data) return null;

  const { pl, bs, sr } = data;
  const totalGst = parseFloat(sr.summary?.total_cgst || 0) + parseFloat(sr.summary?.total_sgst || 0) + parseFloat(sr.summary?.total_igst || 0);

  const quickLinks = [
    { key: 'coa',     label: 'Chart of Accounts',  desc: 'Manage accounts',       icon: <UnorderedListOutlined style={{ fontSize: 24, color: '#1677ff' }} /> },
    { key: 'journal', label: 'Journal Entries',      desc: 'View & create entries', icon: <FileTextOutlined style={{ fontSize: 24, color: '#6366f1' }} /> },
    { key: 'trial',   label: 'Trial Balance',         desc: 'Verify balances',       icon: <FileDoneOutlined style={{ fontSize: 24, color: '#9333ea' }} /> },
    { key: 'pnl',     label: 'Profit & Loss',         desc: 'Income statement',      icon: <LineChartOutlined style={{ fontSize: 24, color: '#16a34a' }} /> },
    { key: 'bs',      label: 'Balance Sheet',         desc: 'Financial position',    icon: <BankOutlined style={{ fontSize: 24, color: '#ea580c' }} /> },
    { key: 'sales',   label: 'Sales & Invoicing',     desc: 'GST invoices',          icon: <ReadOutlined style={{ fontSize: 24, color: BRAND }} /> },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Row gutter={[16, 16]}>
        <Col xs={12} lg={6}>
          <Card size="small" bordered style={{ borderRadius: 12 }}>
            <Statistic title="Total Revenue (FY)" value={fmtINR(pl.total_revenue)} valueStyle={{ color: '#16a34a', fontSize: 20 }}
              suffix={<Text type="secondary" style={{ fontSize: 12 }}>{pl.revenue?.length || 0} accounts</Text>} />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card size="small" bordered style={{ borderRadius: 12 }}>
            <Statistic title="Total Expenses (FY)" value={fmtINR(pl.total_expenses)} valueStyle={{ color: '#dc2626', fontSize: 20 }}
              suffix={<Text type="secondary" style={{ fontSize: 12 }}>{pl.expenses?.length || 0} accounts</Text>} />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card size="small" bordered style={{ borderRadius: 12 }}>
            <Statistic
              title={`Net ${pl.net_profit >= 0 ? 'Profit' : 'Loss'}`}
              value={fmtINR(Math.abs(pl.net_profit))}
              valueStyle={{ color: pl.net_profit >= 0 ? '#16a34a' : '#dc2626', fontSize: 20 }}
              suffix={<Text type="secondary" style={{ fontSize: 12 }}>{pl.net_profit >= 0 ? 'Profit' : 'Loss'}</Text>}
            />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card size="small" bordered style={{ borderRadius: 12 }}>
            <Statistic title="Total Assets" value={fmtINR(bs.total_assets)} valueStyle={{ color: '#1677ff', fontSize: 20 }}
              suffix={<Text type="secondary" style={{ fontSize: 12 }}>{bs.balanced ? '✓ Balanced' : '⚠ Not balanced'}</Text>} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={12} lg={6}>
          <Card size="small" bordered style={{ borderRadius: 12 }}>
            <Statistic title="Sales (FY)" value={fmtINR(sr.summary?.total_sales)} valueStyle={{ color: BRAND, fontSize: 20 }}
              suffix={<Text type="secondary" style={{ fontSize: 12 }}>{sr.summary?.invoice_count || 0} invoices</Text>} />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card size="small" bordered style={{ borderRadius: 12 }}>
            <Statistic title="GST Collected" value={fmtINR(totalGst)} valueStyle={{ color: '#ea580c', fontSize: 20 }} />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card size="small" bordered style={{ borderRadius: 12 }}>
            <Statistic title="Total Liabilities" value={fmtINR(bs.total_liabilities)} valueStyle={{ color: '#ea580c', fontSize: 20 }} />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card size="small" bordered style={{ borderRadius: 12 }}>
            <Statistic title="Total Equity" value={fmtINR(bs.total_equity)} valueStyle={{ color: '#9333ea', fontSize: 20 }} />
          </Card>
        </Col>
      </Row>

      <div>
        <Text type="secondary" style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Quick Access</Text>
        <Row gutter={[12, 12]} style={{ marginTop: 12 }}>
          {quickLinks.map(l => (
            <Col xs={12} lg={8} key={l.key}>
              <Card
                hoverable
                size="small"
                style={{ borderRadius: 12, cursor: 'pointer' }}
                onClick={() => onTabChange(l.key)}
              >
                <Space direction="vertical" size={4}>
                  {l.icon}
                  <Text strong style={{ fontSize: 13 }}>{l.label}</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>{l.desc}</Text>
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    </Space>
  );
}

/* ═══════════════════════════════════════════════
   Tab 1 — Chart of Accounts
   ═══════════════════════════════════════════════ */
function ChartOfAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/accounting/accounts').then(r => setAccounts(r.data)).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filter ? accounts.filter(a => a.account_type === filter) : accounts;
  const grouped = ACCOUNT_TYPES.reduce((g, t) => {
    g[t] = filtered.filter(a => a.account_type === t);
    return g;
  }, {});

  const handleCreate = (values) => {
    setSaving(true);
    api.post('/accounting/accounts', values).then(() => {
      setShowModal(false);
      form.resetFields();
      load();
    }).finally(() => setSaving(false));
  };

  const columns = [
    { title: 'Code', dataIndex: 'code', key: 'code', render: v => <Text code style={{ fontSize: 12 }}>{v}</Text>, width: 90 },
    { title: 'Account Name', dataIndex: 'name', key: 'name', render: v => <Text strong>{v}</Text> },
    { title: 'Description', dataIndex: 'description', key: 'description', render: v => <Text type="secondary">{v || '—'}</Text> },
    {
      title: 'Status', dataIndex: 'is_active', key: 'is_active', width: 100,
      render: v => <Badge status={v ? 'success' : 'default'} text={v ? 'Active' : 'Inactive'} />
    },
  ];

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Card size="small" style={{ borderRadius: 12 }} className="no-print">
        <Space wrap>
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Account Type</Text>
            <Select value={filter} onChange={setFilter} style={{ width: 200 }} placeholder="All Types">
              <Option value="">All Types</Option>
              {ACCOUNT_TYPES.map(t => <Option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</Option>)}
            </Select>
          </div>
          <div style={{ marginLeft: 'auto', alignSelf: 'flex-end', paddingTop: 22 }}>
            <Button type="primary" icon={<PlusOutlined />} style={brandBtn} onClick={() => setShowModal(true)}>
              Add Account
            </Button>
          </div>
        </Space>
      </Card>

      <Spin spinning={loading}>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          {ACCOUNT_TYPES.map(type => {
            const accs = grouped[type];
            if (!accs?.length) return null;
            return (
              <Card
                key={type}
                size="small"
                style={{ borderRadius: 12 }}
                title={
                  <Space>
                    <Tag color={TYPE_COLOR[type]}>{type.charAt(0).toUpperCase() + type.slice(1)} Accounts</Tag>
                    <Tag>{accs.length}</Tag>
                  </Space>
                }
              >
                <Table
                  dataSource={accs}
                  columns={columns}
                  rowKey="id"
                  size="small"
                  pagination={false}
                  locale={{ emptyText: <Empty description="No accounts" imageStyle={{ height: 40 }} /> }}
                />
              </Card>
            );
          })}
        </Space>
      </Spin>

      <Modal
        title="Add Account"
        open={showModal}
        onCancel={() => { setShowModal(false); form.resetFields(); }}
        onOk={() => form.submit()}
        okText={saving ? 'Saving…' : 'Create Account'}
        okButtonProps={{ loading: saving, style: brandBtn }}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleCreate} style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Code" name="code" rules={[{ required: true, message: 'Code is required' }]}>
                <Input placeholder="e.g. 1001" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Account Type" name="account_type" initialValue="asset" rules={[{ required: true }]}>
                <Select>
                  {ACCOUNT_TYPES.map(t => <Option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Account Name" name="name" rules={[{ required: true, message: 'Name is required' }]}>
            <Input placeholder="e.g. Cash in Hand" />
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}

/* ═══════════════════════════════════════════════
   Tab 2 — Journal Entries
   ═══════════════════════════════════════════════ */
function JournalEntries() {
  const [entries, setEntries] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState(fyStart());
  const [to, setTo] = useState(today());
  const [status, setStatus] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [viewEntry, setViewEntry] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/accounting/journal-entries', { params: { from, to, status } })
      .then(r => setEntries(r.data))
      .finally(() => setLoading(false));
  }, [from, to, status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.get('/accounting/accounts').then(r => setAccounts(r.data)); }, []);

  const handleView = (id) => {
    setViewLoading(true);
    api.get(`/accounting/journal-entries/${id}`).then(r => setViewEntry(r.data)).finally(() => setViewLoading(false));
  };

  const handleReverse = (id) => {
    Modal.confirm({
      title: 'Reverse this journal entry?',
      okText: 'Yes, Reverse',
      okButtonProps: { danger: true },
      onOk: () => api.put(`/accounting/journal-entries/${id}/reverse`).then(() => { setViewEntry(null); load(); }),
    });
  };

  const totalDebits = entries.reduce((s, e) => s + parseFloat(e.total_amount || 0), 0);

  const columns = [
    {
      title: 'Entry #', dataIndex: 'entry_number', key: 'entry_number', width: 130,
      render: v => <Text style={{ fontFamily: 'monospace', color: BRAND, fontWeight: 600 }}>{v}</Text>
    },
    {
      title: 'Date', dataIndex: 'entry_date', key: 'entry_date', width: 110,
      render: v => <Text type="secondary">{new Date(v).toLocaleDateString('en-IN')}</Text>
    },
    { title: 'Narration', dataIndex: 'narration', key: 'narration', ellipsis: true },
    {
      title: 'Reference', dataIndex: 'reference', key: 'reference', width: 130,
      render: v => <Text type="secondary">{v || '—'}</Text>
    },
    {
      title: 'Amount (Dr)', dataIndex: 'total_amount', key: 'total_amount', align: 'right', width: 130,
      render: v => <Text strong>{fmtINR(v)}</Text>
    },
    {
      title: 'Status', dataIndex: 'status', key: 'status', width: 100,
      render: v => <StatusTag status={v} />
    },
    {
      title: 'Action', key: 'action', width: 80,
      render: (_, record) => (
        <Button type="link" size="small" style={{ color: BRAND, padding: 0 }} onClick={() => handleView(record.id)}>View</Button>
      )
    },
  ];

  const viewLineColumns = [
    {
      title: 'Account', key: 'account', render: (_, r) => (
        <Space size={4}>
          <Text type="secondary" style={{ fontFamily: 'monospace', fontSize: 11 }}>{r.account_code}</Text>
          <Text>{r.account_name}</Text>
        </Space>
      )
    },
    {
      title: 'Debit', dataIndex: 'debit', key: 'debit', align: 'right', width: 120,
      render: v => v ? <Text style={{ color: '#1677ff', fontWeight: 600 }}>{fmtINR(v)}</Text> : ''
    },
    {
      title: 'Credit', dataIndex: 'credit', key: 'credit', align: 'right', width: 120,
      render: v => v ? <Text style={{ color: '#ea580c', fontWeight: 600 }}>{fmtINR(v)}</Text> : ''
    },
  ];

  const totalDr = viewEntry?.lines?.reduce((s, l) => s + parseFloat(l.debit || 0), 0) || 0;
  const totalCr = viewEntry?.lines?.reduce((s, l) => s + parseFloat(l.credit || 0), 0) || 0;

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Card size="small" style={{ borderRadius: 12 }} className="no-print">
        <Space wrap align="end">
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>From</Text>
            <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13 }} value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>To</Text>
            <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13 }} value={to} onChange={e => setTo(e.target.value)} />
          </div>
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Status</Text>
            <Select value={status} onChange={setStatus} style={{ width: 140 }} placeholder="All">
              <Option value="">All</Option>
              <Option value="draft">Draft</Option>
              <Option value="posted">Posted</Option>
              <Option value="reversed">Reversed</Option>
            </Select>
          </div>
          <Button type="primary" icon={<PlusOutlined />} style={brandBtn} onClick={() => setShowCreate(true)}>
            New Entry
          </Button>
        </Space>
      </Card>

      <Card size="small" style={{ borderRadius: 12 }}>
        <Table
          dataSource={entries}
          columns={columns}
          rowKey="id"
          loading={loading}
          size="small"
          pagination={{ pageSize: 20, showSizeChanger: false }}
          locale={{ emptyText: <Empty description="No journal entries found" imageStyle={{ height: 48 }} /> }}
          summary={() => entries.length > 0 && (
            <Table.Summary.Row style={{ background: '#f5f5f5' }}>
              <Table.Summary.Cell colSpan={4} index={0}>
                <Text strong style={{ fontSize: 12, textTransform: 'uppercase', color: '#666' }}>{entries.length} entries</Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={1} align="right">
                <Text strong>{fmtINR(totalDebits)}</Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={2} colSpan={2} />
            </Table.Summary.Row>
          )}
        />
      </Card>

      {showCreate && (
        <JournalCreateModal
          accounts={accounts}
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); load(); }}
        />
      )}

      <Modal
        title={`Journal Entry — ${viewEntry?.entry_number || '…'}`}
        open={!!(viewEntry || viewLoading)}
        onCancel={() => setViewEntry(null)}
        width={720}
        footer={
          viewEntry?.status === 'posted' ? (
            <Button danger onClick={() => handleReverse(viewEntry.id)}>Reverse Entry</Button>
          ) : null
        }
        destroyOnClose
      >
        {viewLoading ? (
          <div style={{ textAlign: 'center', padding: 32 }}><Spin /></div>
        ) : viewEntry && (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Descriptions size="small" column={2} bordered>
              <Descriptions.Item label="Date">{new Date(viewEntry.entry_date).toLocaleDateString('en-IN')}</Descriptions.Item>
              <Descriptions.Item label="Status"><StatusTag status={viewEntry.status} /></Descriptions.Item>
              <Descriptions.Item label="Narration" span={2}>{viewEntry.narration}</Descriptions.Item>
              <Descriptions.Item label="Reference" span={2}>{viewEntry.reference || '—'}</Descriptions.Item>
            </Descriptions>
            <Table
              dataSource={viewEntry.lines || []}
              columns={viewLineColumns}
              rowKey={(r, i) => i}
              size="small"
              pagination={false}
              summary={() => (
                <Table.Summary.Row style={{ background: '#fafafa', fontWeight: 700 }}>
                  <Table.Summary.Cell index={0}><Text strong>Total</Text></Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right">
                    <Text style={{ color: '#1677ff', fontWeight: 700 }}>{fmtINR(totalDr)}</Text>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={2} align="right">
                    <Text style={{ color: '#ea580c', fontWeight: 700 }}>{fmtINR(totalCr)}</Text>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />
          </Space>
        )}
      </Modal>
    </Space>
  );
}

function JournalCreateModal({ accounts, onClose, onCreated }) {
  const [form, setForm] = useState({ entry_date: today(), narration: '', reference: '' });
  const [lines, setLines] = useState([{ account_id: '', debit: '', credit: '' }, { account_id: '', debit: '', credit: '' }]);
  const [saving, setSaving] = useState(false);

  const updateLine = (idx, field, val) => { const next = [...lines]; next[idx] = { ...next[idx], [field]: val }; setLines(next); };
  const addLine = () => setLines([...lines, { account_id: '', debit: '', credit: '' }]);
  const removeLine = (idx) => { if (lines.length > 2) setLines(lines.filter((_, i) => i !== idx)); };

  const totalDebit = lines.reduce((s, l) => s + (parseFloat(l.debit) || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + (parseFloat(l.credit) || 0), 0);
  const diff = Math.abs(totalDebit - totalCredit);
  const balanced = diff < 0.01;

  const grouped = ACCOUNT_TYPES.reduce((g, t) => { g[t] = accounts.filter(a => a.account_type === t); return g; }, {});

  const handleSubmit = () => {
    if (!balanced) return;
    setSaving(true);
    api.post('/accounting/journal-entries', {
      ...form,
      lines: lines.map(l => ({ account_id: Number(l.account_id), debit: parseFloat(l.debit) || 0, credit: parseFloat(l.credit) || 0 })),
    }).then(() => onCreated()).finally(() => setSaving(false));
  };

  return (
    <Modal
      title="New Journal Entry"
      open
      onCancel={onClose}
      onOk={handleSubmit}
      okText={saving ? 'Saving…' : 'Post Entry'}
      okButtonProps={{ disabled: !balanced || saving, loading: saving, style: balanced ? brandBtn : {} }}
      width={760}
      destroyOnClose
    >
      <Space direction="vertical" size="middle" style={{ width: '100%', marginTop: 12 }}>
        <Row gutter={16}>
          <Col span={8}>
            <div>
              <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Date</Text>
              <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13, width: '100%' }} required value={form.entry_date} onChange={e => setForm({ ...form, entry_date: e.target.value })} />
            </div>
          </Col>
          <Col span={16}>
            <div>
              <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Narration</Text>
              <Input required value={form.narration} onChange={e => setForm({ ...form, narration: e.target.value })} placeholder="Brief description of entry" />
            </div>
          </Col>
        </Row>
        <div>
          <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Reference</Text>
          <Input value={form.reference} onChange={e => setForm({ ...form, reference: e.target.value })} placeholder="Invoice / voucher number" />
        </div>

        <div>
          <Row style={{ marginBottom: 8 }}>
            <Col span={12}><Text style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#888' }}>Account</Text></Col>
            <Col span={5} style={{ textAlign: 'right' }}><Text style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#888' }}>Debit (Dr)</Text></Col>
            <Col span={5} style={{ textAlign: 'right' }}><Text style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#888' }}>Credit (Cr)</Text></Col>
            <Col span={2} />
          </Row>
          <Space direction="vertical" size={6} style={{ width: '100%' }}>
            {lines.map((line, idx) => (
              <Row key={idx} gutter={8} align="middle">
                <Col span={12}>
                  <select
                    style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 8px', fontSize: 13, width: '100%' }}
                    value={line.account_id}
                    onChange={e => updateLine(idx, 'account_id', e.target.value)}
                    required
                  >
                    <option value="">Select account…</option>
                    {ACCOUNT_TYPES.map(t => grouped[t]?.length ? (
                      <optgroup key={t} label={t.charAt(0).toUpperCase() + t.slice(1)}>
                        {grouped[t].map(a => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                      </optgroup>
                    ) : null)}
                  </select>
                </Col>
                <Col span={5}>
                  <input type="number" step="0.01" min="0"
                    style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 8px', fontSize: 13, width: '100%', textAlign: 'right' }}
                    placeholder="0.00" value={line.debit} onChange={e => updateLine(idx, 'debit', e.target.value)} />
                </Col>
                <Col span={5}>
                  <input type="number" step="0.01" min="0"
                    style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 8px', fontSize: 13, width: '100%', textAlign: 'right' }}
                    placeholder="0.00" value={line.credit} onChange={e => updateLine(idx, 'credit', e.target.value)} />
                </Col>
                <Col span={2} style={{ textAlign: 'center' }}>
                  <Button type="text" size="small" danger disabled={lines.length <= 2} onClick={() => removeLine(idx)}>✕</Button>
                </Col>
              </Row>
            ))}
          </Space>
          <Button type="link" style={{ color: BRAND, padding: '8px 0 0' }} onClick={addLine}>+ Add line</Button>
        </div>

        <Alert
          type={balanced ? 'success' : 'error'}
          message={
            <Space size="large">
              <span>Debit: <strong>{fmtINR(totalDebit)}</strong></span>
              <span>Credit: <strong>{fmtINR(totalCredit)}</strong></span>
              <strong>{balanced ? '✓ Balanced' : `Difference: ${fmtINR(diff)}`}</strong>
            </Space>
          }
          showIcon={false}
        />
      </Space>
    </Modal>
  );
}

/* ═══════════════════════════════════════════════
   Tab 3 — General Ledger
   ═══════════════════════════════════════════════ */
function GeneralLedger() {
  const [accounts, setAccounts] = useState([]);
  const [accountId, setAccountId] = useState('');
  const [from, setFrom] = useState(fyStart());
  const [to, setTo] = useState(today());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { api.get('/accounting/accounts').then(r => setAccounts(r.data)); }, []);

  useEffect(() => {
    if (!accountId) { setData(null); return; }
    setLoading(true);
    api.get(`/accounting/ledger/${accountId}`, { params: { from, to } })
      .then(r => setData(r.data))
      .finally(() => setLoading(false));
  }, [accountId, from, to]);

  const grouped = ACCOUNT_TYPES.reduce((g, t) => { g[t] = accounts.filter(a => a.account_type === t); return g; }, {});

  const columns = [
    {
      title: 'Date', dataIndex: 'entry_date', key: 'entry_date', width: 110,
      render: v => <Text type="secondary">{new Date(v).toLocaleDateString('en-IN')}</Text>
    },
    {
      title: 'Entry #', dataIndex: 'entry_number', key: 'entry_number', width: 130,
      render: v => <Text style={{ fontFamily: 'monospace', fontSize: 12, color: BRAND, fontWeight: 600 }}>{v}</Text>
    },
    { title: 'Narration', dataIndex: 'narration', key: 'narration', ellipsis: true },
    {
      title: 'Debit', dataIndex: 'debit', key: 'debit', align: 'right', width: 120,
      render: v => v ? <Text style={{ color: '#1677ff' }}>{fmtINR(v)}</Text> : ''
    },
    {
      title: 'Credit', dataIndex: 'credit', key: 'credit', align: 'right', width: 120,
      render: v => v ? <Text style={{ color: '#ea580c' }}>{fmtINR(v)}</Text> : ''
    },
    {
      title: 'Balance', dataIndex: 'running_balance', key: 'running_balance', align: 'right', width: 130,
      render: v => <Text strong>{fmtINR(v)}</Text>
    },
  ];

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Card size="small" style={{ borderRadius: 12 }} className="no-print">
        <Space wrap align="end">
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Account</Text>
            <select
              style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13, width: 280 }}
              value={accountId}
              onChange={e => setAccountId(e.target.value)}
            >
              <option value="">Select account…</option>
              {ACCOUNT_TYPES.map(t => grouped[t]?.length ? (
                <optgroup key={t} label={t.charAt(0).toUpperCase() + t.slice(1)}>
                  {grouped[t].map(a => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                </optgroup>
              ) : null)}
            </select>
          </div>
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>From</Text>
            <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13 }} value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>To</Text>
            <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13 }} value={to} onChange={e => setTo(e.target.value)} />
          </div>
          {data && <PrintBtn />}
        </Space>
      </Card>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 48 }}><Spin size="large" /></div>
      ) : data ? (
        <Card
          size="small"
          style={{ borderRadius: 12 }}
          title={
            <Space>
              <Text strong>{data.account?.name}</Text>
              <TypeTag type={data.account?.account_type} />
              <Text type="secondary" style={{ fontFamily: 'monospace', fontSize: 12 }}>{data.account?.code}</Text>
            </Space>
          }
          extra={
            <Space direction="vertical" size={0} style={{ textAlign: 'right' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>Closing Balance</Text>
              <Text strong style={{ fontSize: 18 }}>{fmtINR(data.closing_balance)}</Text>
            </Space>
          }
        >
          <Table
            dataSource={data.entries || []}
            columns={columns}
            rowKey={(_, i) => i}
            size="small"
            pagination={{ pageSize: 30, showSizeChanger: false }}
            locale={{ emptyText: <Empty description="No transactions" imageStyle={{ height: 40 }} /> }}
            title={() => (
              <div style={{ background: '#eff6ff', borderRadius: 6, padding: '8px 12px', display: 'flex', justifyContent: 'space-between' }}>
                <Text style={{ color: '#1d4ed8', fontWeight: 600, fontSize: 12, textTransform: 'uppercase' }}>Opening Balance</Text>
                <Text style={{ color: '#1d4ed8', fontWeight: 700 }}>{fmtINR(data.opening_balance)}</Text>
              </div>
            )}
            summary={() => (
              <Table.Summary.Row style={{ background: '#f5f5f5' }}>
                <Table.Summary.Cell colSpan={5} index={0}>
                  <Text strong style={{ fontSize: 12, textTransform: 'uppercase', color: '#666' }}>Closing Balance</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right">
                  <Text strong style={{ fontSize: 15 }}>{fmtINR(data.closing_balance)}</Text>
                </Table.Summary.Cell>
              </Table.Summary.Row>
            )}
          />
        </Card>
      ) : (
        <Card style={{ borderRadius: 12 }}>
          <Empty description="Select an account to view its ledger" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ padding: '48px 0' }} />
        </Card>
      )}
    </Space>
  );
}

/* ═══════════════════════════════════════════════
   Tab 4 — Trial Balance
   ═══════════════════════════════════════════════ */
function TrialBalance() {
  const [from, setFrom] = useState(fyStart());
  const [to, setTo] = useState(today());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/accounting/trial-balance', { params: { from, to } })
      .then(r => setData(r.data))
      .finally(() => setLoading(false));
  }, [from, to]);

  const balanced = data && Math.abs((data.totals?.debit || 0) - (data.totals?.credit || 0)) < 0.01;

  const grouped = ACCOUNT_TYPES.reduce((g, t) => {
    g[t] = (data?.accounts || []).filter(a => a.account_type === t);
    return g;
  }, {});

  const buildRows = () => {
    const rows = [];
    ACCOUNT_TYPES.forEach(type => {
      const accs = grouped[type];
      if (!accs?.length) return;
      rows.push({ _isGroupHeader: true, type, key: `hdr-${type}` });
      accs.forEach((a, i) => rows.push({ ...a, key: `${type}-${i}`, _isRow: true }));
      const subtotalDr = accs.filter(a => a.balance_type === 'debit').reduce((s, a) => s + a.balance, 0);
      const subtotalCr = accs.filter(a => a.balance_type === 'credit').reduce((s, a) => s + a.balance, 0);
      rows.push({ _isSubtotal: true, type, subtotalDr, subtotalCr, key: `sub-${type}` });
    });
    return rows;
  };

  const columns = [
    {
      title: 'Code', key: 'code', width: 90,
      render: (_, r) => {
        if (r._isGroupHeader) return null;
        if (r._isSubtotal) return null;
        return <Text style={{ fontFamily: 'monospace', fontSize: 12, color: '#888' }}>{r.code}</Text>;
      }
    },
    {
      title: 'Account Name', key: 'name',
      render: (_, r) => {
        if (r._isGroupHeader) return <Text strong style={{ textTransform: 'uppercase', fontSize: 11, letterSpacing: '0.05em', color: (TYPE_COLOR[r.type] === 'blue' ? '#1d4ed8' : r.type === 'revenue' ? '#16a34a' : r.type === 'expense' ? '#dc2626' : r.type === 'equity' ? '#9333ea' : '#ea580c') }}>{r.type}</Text>;
        if (r._isSubtotal) return <Text style={{ fontSize: 12, fontWeight: 600 }}>Subtotal — {r.type.charAt(0).toUpperCase() + r.type.slice(1)}</Text>;
        return <Text>{r.name}</Text>;
      }
    },
    {
      title: 'Type', key: 'type_tag', width: 100,
      render: (_, r) => {
        if (r._isGroupHeader || r._isSubtotal) return null;
        return <TypeTag type={r.account_type} />;
      }
    },
    {
      title: 'Debit (Dr)', key: 'debit', align: 'right', width: 140,
      render: (_, r) => {
        if (r._isGroupHeader) return null;
        if (r._isSubtotal) return r.subtotalDr ? <Text style={{ color: '#1677ff', fontWeight: 600 }}>{fmtINR(r.subtotalDr)}</Text> : '';
        return r.balance_type === 'debit' ? <Text style={{ color: '#1677ff' }}>{fmtINR(r.balance)}</Text> : '';
      }
    },
    {
      title: 'Credit (Cr)', key: 'credit', align: 'right', width: 140,
      render: (_, r) => {
        if (r._isGroupHeader) return null;
        if (r._isSubtotal) return r.subtotalCr ? <Text style={{ color: '#ea580c', fontWeight: 600 }}>{fmtINR(r.subtotalCr)}</Text> : '';
        return r.balance_type === 'credit' ? <Text style={{ color: '#ea580c' }}>{fmtINR(r.balance)}</Text> : '';
      }
    },
  ];

  const rows = data ? buildRows() : [];

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Card size="small" style={{ borderRadius: 12 }} className="no-print">
        <Space wrap align="end">
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>From</Text>
            <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13 }} value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>To</Text>
            <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13 }} value={to} onChange={e => setTo(e.target.value)} />
          </div>
          <PrintBtn />
        </Space>
      </Card>

      {data && (
        <Alert
          type={balanced ? 'success' : 'error'}
          icon={balanced ? <CheckCircleOutlined /> : <WarningOutlined />}
          showIcon
          message={balanced
            ? 'Trial Balance is balanced — Debits equal Credits'
            : `Trial Balance is NOT balanced. Difference: ${fmtINR(Math.abs((data.totals?.debit || 0) - (data.totals?.credit || 0)))}`
          }
        />
      )}

      <Card size="small" style={{ borderRadius: 12 }}>
        <Table
          dataSource={rows}
          columns={columns}
          rowKey="key"
          loading={loading}
          size="small"
          pagination={false}
          locale={{ emptyText: <Empty description="No data" imageStyle={{ height: 40 }} /> }}
          rowClassName={r => r._isGroupHeader ? 'trial-group-header' : r._isSubtotal ? 'trial-subtotal' : ''}
          summary={() => data && (
            <Table.Summary.Row style={{ background: '#1f2937', color: '#fff' }}>
              <Table.Summary.Cell colSpan={3} index={0}>
                <Text strong style={{ color: '#fff', textTransform: 'uppercase', fontSize: 12 }}>Grand Total</Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={1} align="right">
                <Text strong style={{ color: '#93c5fd', fontSize: 15 }}>{fmtINR(data.totals?.debit)}</Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={2} align="right">
                <Text strong style={{ color: '#fdba74', fontSize: 15 }}>{fmtINR(data.totals?.credit)}</Text>
              </Table.Summary.Cell>
            </Table.Summary.Row>
          )}
        />
      </Card>
    </Space>
  );
}

/* ═══════════════════════════════════════════════
   Tab 5 — Profit & Loss
   ═══════════════════════════════════════════════ */
function ProfitLoss() {
  const [from, setFrom] = useState(fyStart());
  const [to, setTo] = useState(today());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/accounting/profit-loss', { params: { from, to } })
      .then(r => setData(r.data))
      .finally(() => setLoading(false));
  }, [from, to]);

  const netProfit = data?.net_profit || 0;
  const margin = data?.total_revenue > 0 ? ((netProfit / data.total_revenue) * 100).toFixed(1) : 0;

  const revColumns = [
    { title: 'Code', dataIndex: 'code', key: 'code', width: 80, render: v => <Text style={{ fontFamily: 'monospace', fontSize: 12, color: '#888' }}>{v}</Text> },
    { title: 'Account', dataIndex: 'name', key: 'name' },
    { title: 'Amount', dataIndex: 'amount', key: 'amount', align: 'right', width: 130, render: v => <Text style={{ color: '#16a34a', fontWeight: 600 }}>{fmtINR(v)}</Text> },
  ];

  const expColumns = [
    { title: 'Code', dataIndex: 'code', key: 'code', width: 80, render: v => <Text style={{ fontFamily: 'monospace', fontSize: 12, color: '#888' }}>{v}</Text> },
    { title: 'Account', dataIndex: 'name', key: 'name' },
    { title: 'Amount', dataIndex: 'amount', key: 'amount', align: 'right', width: 130, render: v => <Text style={{ color: '#dc2626', fontWeight: 600 }}>{fmtINR(v)}</Text> },
  ];

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Card size="small" style={{ borderRadius: 12 }} className="no-print">
        <Space wrap align="end">
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>From</Text>
            <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13 }} value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>To</Text>
            <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13 }} value={to} onChange={e => setTo(e.target.value)} />
          </div>
          <PrintBtn />
        </Space>
      </Card>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 64 }}><Spin size="large" /></div>
      ) : data ? (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} lg={8}>
              <Card size="small" style={{ borderRadius: 12 }}>
                <Statistic title="Total Revenue" value={fmtINR(data.total_revenue)} valueStyle={{ color: '#16a34a', fontSize: 20 }}
                  suffix={<Text type="secondary" style={{ fontSize: 12 }}>{data.revenue?.length || 0} accounts</Text>} />
              </Card>
            </Col>
            <Col xs={24} lg={8}>
              <Card size="small" style={{ borderRadius: 12 }}>
                <Statistic title="Total Expenses" value={fmtINR(data.total_expenses)} valueStyle={{ color: '#dc2626', fontSize: 20 }}
                  suffix={<Text type="secondary" style={{ fontSize: 12 }}>{data.expenses?.length || 0} accounts</Text>} />
              </Card>
            </Col>
            <Col xs={24} lg={8}>
              <Card size="small" style={{ borderRadius: 12 }}>
                <Statistic
                  title={`Net ${netProfit >= 0 ? 'Profit' : 'Loss'}`}
                  value={fmtINR(Math.abs(netProfit))}
                  valueStyle={{ color: netProfit >= 0 ? '#16a34a' : '#dc2626', fontSize: 20 }}
                  suffix={<Text type="secondary" style={{ fontSize: 12 }}>Margin: {margin}%</Text>}
                />
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
              <Card
                size="small"
                style={{ borderRadius: 12, border: '1px solid #bbf7d0' }}
                title={<Space><Tag color="green">↑ Revenue</Tag><Text strong style={{ color: '#16a34a' }}>{fmtINR(data.total_revenue)}</Text></Space>}
              >
                <Table
                  dataSource={data.revenue || []}
                  columns={revColumns}
                  rowKey={(_, i) => i}
                  size="small"
                  pagination={false}
                  locale={{ emptyText: <Empty description="No revenue entries" imageStyle={{ height: 32 }} /> }}
                  summary={() => (
                    <Table.Summary.Row style={{ background: '#f0fdf4' }}>
                      <Table.Summary.Cell colSpan={2} index={0}><Text strong style={{ color: '#15803d', textTransform: 'uppercase', fontSize: 11 }}>Total Revenue</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={1} align="right"><Text strong style={{ color: '#15803d', fontSize: 15 }}>{fmtINR(data.total_revenue)}</Text></Table.Summary.Cell>
                    </Table.Summary.Row>
                  )}
                />
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card
                size="small"
                style={{ borderRadius: 12, border: '1px solid #fecaca' }}
                title={<Space><Tag color="red">↓ Expenses</Tag><Text strong style={{ color: '#dc2626' }}>{fmtINR(data.total_expenses)}</Text></Space>}
              >
                <Table
                  dataSource={data.expenses || []}
                  columns={expColumns}
                  rowKey={(_, i) => i}
                  size="small"
                  pagination={false}
                  locale={{ emptyText: <Empty description="No expense entries" imageStyle={{ height: 32 }} /> }}
                  summary={() => (
                    <Table.Summary.Row style={{ background: '#fef2f2' }}>
                      <Table.Summary.Cell colSpan={2} index={0}><Text strong style={{ color: '#b91c1c', textTransform: 'uppercase', fontSize: 11 }}>Total Expenses</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={1} align="right"><Text strong style={{ color: '#b91c1c', fontSize: 15 }}>{fmtINR(data.total_expenses)}</Text></Table.Summary.Cell>
                    </Table.Summary.Row>
                  )}
                />
              </Card>
            </Col>
          </Row>

          <Card
            style={{
              borderRadius: 16,
              border: `2px solid ${netProfit >= 0 ? '#86efac' : '#fca5a5'}`,
              background: netProfit >= 0 ? 'linear-gradient(135deg, #f0fdf4, #ecfdf5)' : 'linear-gradient(135deg, #fef2f2, #fff1f2)',
            }}
          >
            <Row justify="space-between" align="middle">
              <Col>
                <Text strong style={{ color: netProfit >= 0 ? '#15803d' : '#b91c1c', fontSize: 15 }}>
                  Net {netProfit >= 0 ? 'Profit' : 'Loss'}
                </Text>
                <br />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  For period {new Date(from).toLocaleDateString('en-IN')} — {new Date(to).toLocaleDateString('en-IN')}
                </Text>
              </Col>
              <Col style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 36, fontWeight: 900, color: netProfit >= 0 ? '#15803d' : '#dc2626' }}>
                  {fmtINR(Math.abs(netProfit))}
                </div>
                <Text style={{ color: netProfit >= 0 ? '#16a34a' : '#ef4444', fontWeight: 600 }}>Margin: {margin}%</Text>
              </Col>
            </Row>
          </Card>
        </Space>
      ) : null}
    </Space>
  );
}

/* ═══════════════════════════════════════════════
   Tab 6 — Balance Sheet
   ═══════════════════════════════════════════════ */
function BalanceSheet() {
  const [asOf, setAsOf] = useState(today());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/accounting/balance-sheet', { params: { as_of: asOf } })
      .then(r => setData(r.data))
      .finally(() => setLoading(false));
  }, [asOf]);

  const bsColumns = [
    { title: 'Code', dataIndex: 'code', key: 'code', width: 80, render: v => <Text style={{ fontFamily: 'monospace', fontSize: 12, color: '#888' }}>{v}</Text> },
    { title: 'Account', dataIndex: 'name', key: 'name' },
    { title: 'Balance', dataIndex: 'balance', key: 'balance', align: 'right', width: 130, render: v => <Text strong>{fmtINR(v)}</Text> },
  ];

  const BSSection = ({ title, items, total, colorStyle }) => {
    const borderColor = { asset: '#bfdbfe', liability: '#fed7aa', equity: '#e9d5ff' }[colorStyle] || '#e5e7eb';
    const titleColor = { asset: '#1d4ed8', liability: '#c2410c', equity: '#7c3aed' }[colorStyle] || '#374151';
    const summaryBg = { asset: '#eff6ff', liability: '#fff7ed', equity: '#faf5ff' }[colorStyle] || '#f9fafb';

    return (
      <Card
        size="small"
        style={{ borderRadius: 12, border: `1px solid ${borderColor}` }}
        title={
          <Space>
            <Text strong style={{ color: titleColor }}>{title}</Text>
            <Text strong style={{ color: titleColor }}>{fmtINR(total)}</Text>
          </Space>
        }
      >
        <Table
          dataSource={items || []}
          columns={bsColumns}
          rowKey={(_, i) => i}
          size="small"
          pagination={false}
          locale={{ emptyText: <Empty description="No entries" imageStyle={{ height: 32 }} /> }}
          summary={() => (
            <Table.Summary.Row style={{ background: summaryBg }}>
              <Table.Summary.Cell colSpan={2} index={0}>
                <Text strong style={{ color: titleColor, textTransform: 'uppercase', fontSize: 11 }}>Total {title}</Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={1} align="right">
                <Text strong style={{ color: titleColor, fontSize: 15 }}>{fmtINR(total)}</Text>
              </Table.Summary.Cell>
            </Table.Summary.Row>
          )}
        />
      </Card>
    );
  };

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Card size="small" style={{ borderRadius: 12 }} className="no-print">
        <Space wrap align="end">
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>As of Date</Text>
            <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13 }} value={asOf} onChange={e => setAsOf(e.target.value)} />
          </div>
          <PrintBtn />
        </Space>
      </Card>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 64 }}><Spin size="large" /></div>
      ) : data ? (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} lg={8}>
              <Card size="small" style={{ borderRadius: 12 }}>
                <Statistic title="Total Assets" value={fmtINR(data.total_assets)} valueStyle={{ color: '#1677ff', fontSize: 20 }} />
              </Card>
            </Col>
            <Col xs={24} lg={8}>
              <Card size="small" style={{ borderRadius: 12 }}>
                <Statistic title="Total Liabilities" value={fmtINR(data.total_liabilities)} valueStyle={{ color: '#ea580c', fontSize: 20 }} />
              </Card>
            </Col>
            <Col xs={24} lg={8}>
              <Card size="small" style={{ borderRadius: 12 }}>
                <Statistic title="Total Equity" value={fmtINR(data.total_equity)} valueStyle={{ color: '#9333ea', fontSize: 20 }}
                  suffix={<Text type="secondary" style={{ fontSize: 12 }}>{data.balanced ? '✓ Balanced' : '⚠ Not balanced'}</Text>} />
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
              <BSSection title="Assets" items={data.assets} total={data.total_assets} colorStyle="asset" />
            </Col>
            <Col xs={24} lg={12}>
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <BSSection title="Liabilities" items={data.liabilities} total={data.total_liabilities} colorStyle="liability" />
                <BSSection title="Equity" items={data.equity} total={data.total_equity} colorStyle="equity" />
              </Space>
            </Col>
          </Row>

          <Card
            style={{
              borderRadius: 16,
              border: `2px solid ${data.balanced ? '#86efac' : '#fca5a5'}`,
              background: data.balanced ? '#f0fdf4' : '#fef2f2',
            }}
          >
            <Row justify="space-between" align="middle">
              <Col>
                <Text strong style={{ color: data.balanced ? '#15803d' : '#b91c1c', fontSize: 15 }}>
                  {data.balanced ? '✓ Balance Sheet is Balanced' : '⚠ Balance Sheet is NOT Balanced'}
                </Text>
                <br />
                <Text type="secondary" style={{ fontSize: 12 }}>Assets = Liabilities + Equity</Text>
              </Col>
              <Col style={{ textAlign: 'right' }}>
                <Text type="secondary">As of <strong>{new Date(asOf).toLocaleDateString('en-IN')}</strong></Text>
                <br />
                <Text strong style={{ color: data.balanced ? '#15803d' : '#b91c1c' }}>
                  {fmtINR(data.total_assets)} = {fmtINR(data.total_liabilities + data.total_equity)}
                </Text>
              </Col>
            </Row>
          </Card>
        </Space>
      ) : null}
    </Space>
  );
}

/* ═══════════════════════════════════════════════
   Tab 7 — Sales & Invoicing
   ═══════════════════════════════════════════════ */
function SalesInvoicing() {
  const [invoices, setInvoices]       = useState([]);
  const [report, setReport]           = useState(null);
  const [loading, setLoading]         = useState(true);
  const [from, setFrom]               = useState(fyStart());
  const [to, setTo]                   = useState(today());
  const [status, setStatus]           = useState('');
  const [showCreate, setShowCreate]   = useState(false);
  const [activeView, setActiveView]   = useState('invoices');
  const [viewInvoice, setViewInvoice] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [emailModal, setEmailModal]   = useState(null);
  const [emailAddr, setEmailAddr]     = useState('');
  const [sending, setSending]         = useState(false);
  const [sendMsg, setSendMsg]         = useState('');
  const [downloading, setDownloading] = useState(null);
  const invoiceRef = useRef(null);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get('/accounting/sales-invoices', { params: { from, to, status } }),
      api.get('/accounting/sales-report',   { params: { from, to } }),
    ]).then(([inv, rep]) => {
      setInvoices(inv.data);
      setReport(rep.data);
    }).finally(() => setLoading(false));
  }, [from, to, status]);

  useEffect(() => { load(); }, [load]);

  const openView = (inv) => {
    setViewLoading(true);
    api.get(`/accounting/sales-invoices/${inv.id}`)
      .then(r => setViewInvoice(r.data))
      .finally(() => setViewLoading(false));
  };

  const handleDownload = async (inv) => {
    setDownloading(inv.id);
    try {
      const detail = await api.get(`/accounting/sales-invoices/${inv.id}`).then(r => r.data);
      const container = document.createElement('div');
      container.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;background:#fff;z-index:-1;';
      document.body.appendChild(container);
      const { createRoot } = await import('react-dom/client');
      const root = createRoot(container);
      root.render(React.createElement(InvoiceTemplate, { invoice: detail, items: detail.items || [] }));
      await new Promise(r => setTimeout(r, 800));
      const canvas = await html2canvas(container, { scale: 2, useCORS: true, backgroundColor: '#fff' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = (canvas.height * pdfW) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH);
      pdf.save(`${detail.invoice_number}.pdf`);
      root.unmount();
      document.body.removeChild(container);
    } finally {
      setDownloading(null);
    }
  };

  const handleSendEmail = (inv) => {
    setEmailModal(inv);
    setEmailAddr('');
    setSendMsg('');
  };

  const submitEmail = async (e) => {
    e.preventDefault();
    setSending(true);
    setSendMsg('');
    try {
      await api.post(`/accounting/sales-invoices/${emailModal.id}/send-email`, { email: emailAddr });
      setSendMsg('success:Invoice sent successfully to ' + emailAddr);
      setTimeout(() => { setEmailModal(null); setSendMsg(''); }, 2000);
    } catch (err) {
      setSendMsg('error:' + (err.response?.data?.error || 'Failed to send email'));
    } finally {
      setSending(false);
    }
  };

  const totalGst = parseFloat(report?.summary?.total_cgst || 0) + parseFloat(report?.summary?.total_sgst || 0) + parseFloat(report?.summary?.total_igst || 0);

  const invoiceColumns = [
    {
      title: 'Invoice #', dataIndex: 'invoice_number', key: 'invoice_number', width: 130,
      render: v => <Text style={{ fontFamily: 'monospace', fontSize: 12, color: BRAND, fontWeight: 600 }}>{v}</Text>
    },
    {
      title: 'Date', dataIndex: 'invoice_date', key: 'invoice_date', width: 110,
      render: v => <Text type="secondary">{new Date(v).toLocaleDateString('en-IN')}</Text>
    },
    { title: 'Customer', dataIndex: 'customer_name', key: 'customer_name', render: v => <Text strong>{v}</Text> },
    {
      title: 'State', dataIndex: 'customer_state', key: 'customer_state', width: 100,
      render: v => <Text type="secondary">{v || '—'}</Text>
    },
    {
      title: 'Subtotal', dataIndex: 'subtotal', key: 'subtotal', align: 'right', width: 110,
      render: v => <Text>{fmtINR(v)}</Text>
    },
    {
      title: 'GST', key: 'gst', align: 'right', width: 100,
      render: (_, r) => <Text style={{ color: '#ea580c' }}>{fmtINR(parseFloat(r.cgst_amount || 0) + parseFloat(r.sgst_amount || 0) + parseFloat(r.igst_amount || 0))}</Text>
    },
    {
      title: 'Total', dataIndex: 'total_amount', key: 'total_amount', align: 'right', width: 120,
      render: v => <Text strong>{fmtINR(v)}</Text>
    },
    {
      title: 'Status', dataIndex: 'status', key: 'status', width: 90,
      render: v => <StatusTag status={v} />
    },
    {
      title: 'Actions', key: 'actions', width: 110,
      render: (_, inv) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<EyeOutlined />} style={{ color: BRAND }} title="View Invoice" onClick={() => openView(inv)} />
          <Button type="text" size="small" icon={downloading === inv.id ? <LoadingOutlined /> : <DownloadOutlined />} style={{ color: '#dc2626' }} title="Download PDF" disabled={downloading === inv.id} onClick={() => handleDownload(inv)} />
          <Button type="text" size="small" icon={<MailOutlined />} style={{ color: '#16a34a' }} title="Send Email" onClick={() => handleSendEmail(inv)} />
        </Space>
      )
    },
  ];

  const custColumns = [
    { title: '#', key: 'idx', width: 50, render: (_, __, i) => <Text type="secondary">{i + 1}</Text> },
    { title: 'Customer', dataIndex: 'customer_name', key: 'customer_name', render: v => <Text strong>{v}</Text> },
    { title: 'Invoices', dataIndex: 'invoices', key: 'invoices', align: 'right', width: 100 },
    { title: 'Total Sales', dataIndex: 'total', key: 'total', align: 'right', width: 130, render: v => <Text strong style={{ color: BRAND }}>{fmtINR(v)}</Text> },
  ];

  const svcColumns = [
    { title: 'Service Type', dataIndex: 'service_type', key: 'service_type', render: v => <Text strong>{v}</Text> },
    { title: 'Line Items', dataIndex: 'items', key: 'items', align: 'right', width: 110 },
    { title: 'Total Revenue', dataIndex: 'total', key: 'total', align: 'right', width: 130, render: v => <Text strong style={{ color: BRAND }}>{fmtINR(v)}</Text> },
  ];

  const subViewItems = [
    { key: 'invoices', label: 'Invoices' },
    { key: 'by_customer', label: 'By Customer' },
    { key: 'by_service', label: 'By Service' },
  ];

  const sendMsgType = sendMsg.startsWith('success:') ? 'success' : 'error';
  const sendMsgText = sendMsg ? sendMsg.replace(/^(success|error):/, '') : '';

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Card size="small" style={{ borderRadius: 12 }} className="no-print">
        <Space wrap align="end">
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>From</Text>
            <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13 }} value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>To</Text>
            <input type="date" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13 }} value={to} onChange={e => setTo(e.target.value)} />
          </div>
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Status</Text>
            <Select value={status} onChange={setStatus} style={{ width: 140 }} placeholder="All">
              <Option value="">All</Option>
              <Option value="draft">Draft</Option>
              <Option value="pending">Pending</Option>
              <Option value="paid">Paid</Option>
              <Option value="overdue">Overdue</Option>
              <Option value="cancelled">Cancelled</Option>
            </Select>
          </div>
          <Button type="primary" icon={<PlusOutlined />} style={brandBtn} onClick={() => setShowCreate(true)}>
            New Invoice
          </Button>
        </Space>
      </Card>

      {report && (
        <Row gutter={[12, 12]}>
          <Col xs={12} lg={5}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Invoices" value={report.summary?.invoice_count || 0} valueStyle={{ fontSize: 20 }} /></Card></Col>
          <Col xs={12} lg={5}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Taxable Sales" value={fmtINR(report.summary?.total_sales)} valueStyle={{ color: BRAND, fontSize: 18 }} /></Card></Col>
          <Col xs={12} lg={4}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="CGST" value={fmtINR(report.summary?.total_cgst)} valueStyle={{ color: '#ea580c', fontSize: 18 }} /></Card></Col>
          <Col xs={12} lg={5}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="SGST / IGST" value={fmtINR(parseFloat(report.summary?.total_sgst || 0) + parseFloat(report.summary?.total_igst || 0))} valueStyle={{ color: '#ea580c', fontSize: 18 }} /></Card></Col>
          <Col xs={24} lg={5}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Grand Total" value={fmtINR(report.summary?.grand_total)} valueStyle={{ color: '#16a34a', fontSize: 18 }} suffix={<Text type="secondary" style={{ fontSize: 11 }}>GST: {fmtINR(totalGst)}</Text>} /></Card></Col>
        </Row>
      )}

      <Card
        size="small"
        style={{ borderRadius: 12 }}
        tabList={subViewItems}
        activeTabKey={activeView}
        onTabChange={setActiveView}
        tabBarExtraContent={null}
      >
        {activeView === 'invoices' && (
          <Table
            dataSource={invoices}
            columns={invoiceColumns}
            rowKey="id"
            loading={loading}
            size="small"
            pagination={{ pageSize: 20, showSizeChanger: false }}
            locale={{ emptyText: <Empty description="No invoices found" imageStyle={{ height: 48 }} /> }}
            summary={() => invoices.length > 0 && (
              <Table.Summary.Row style={{ background: '#f5f5f5' }}>
                <Table.Summary.Cell colSpan={4} index={0}>
                  <Text strong style={{ fontSize: 12, textTransform: 'uppercase', color: '#666' }}>{invoices.length} invoices</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right">
                  <Text strong>{fmtINR(invoices.reduce((s, i) => s + parseFloat(i.subtotal || 0), 0))}</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={2} align="right">
                  <Text strong style={{ color: '#ea580c' }}>{fmtINR(invoices.reduce((s, i) => s + parseFloat(i.cgst_amount || 0) + parseFloat(i.sgst_amount || 0) + parseFloat(i.igst_amount || 0), 0))}</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={3} align="right">
                  <Text strong style={{ color: '#16a34a' }}>{fmtINR(invoices.reduce((s, i) => s + parseFloat(i.total_amount || 0), 0))}</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={4} colSpan={2} />
              </Table.Summary.Row>
            )}
          />
        )}
        {activeView === 'by_customer' && (
          <Table
            dataSource={report?.by_customer || []}
            columns={custColumns}
            rowKey={(_, i) => i}
            loading={loading}
            size="small"
            pagination={false}
            locale={{ emptyText: <Empty description="No data" imageStyle={{ height: 40 }} /> }}
          />
        )}
        {activeView === 'by_service' && (
          <Table
            dataSource={report?.by_service || []}
            columns={svcColumns}
            rowKey={(_, i) => i}
            loading={loading}
            size="small"
            pagination={false}
            locale={{ emptyText: <Empty description="No data" imageStyle={{ height: 40 }} /> }}
          />
        )}
      </Card>

      {/* Invoice View Modal */}
      <Modal
        title={viewInvoice ? `Invoice — ${viewInvoice.invoice_number}` : 'Loading…'}
        open={!!(viewInvoice || viewLoading)}
        onCancel={() => setViewInvoice(null)}
        width={860}
        footer={
          viewInvoice ? (
            <Space>
              <Button
                icon={downloading === viewInvoice.id ? <LoadingOutlined /> : <DownloadOutlined />}
                danger
                loading={downloading === viewInvoice.id}
                onClick={() => handleDownload(viewInvoice)}
              >
                {downloading === viewInvoice.id ? 'Generating…' : 'Download PDF'}
              </Button>
              <Button
                icon={<MailOutlined />}
                style={{ background: '#16a34a', borderColor: '#16a34a', color: '#fff' }}
                onClick={() => handleSendEmail(viewInvoice)}
              >
                Send Email
              </Button>
            </Space>
          ) : null
        }
        destroyOnClose
      >
        <div ref={invoiceRef}>
          {viewLoading ? (
            <div style={{ textAlign: 'center', padding: 48 }}><Spin size="large" /></div>
          ) : (
            <InvoiceTemplate invoice={viewInvoice} items={viewInvoice?.items || []} />
          )}
        </div>
      </Modal>

      {/* Send Email Modal */}
      <Modal
        title={`Send Invoice — ${emailModal?.invoice_number}`}
        open={!!emailModal}
        onCancel={() => setEmailModal(null)}
        footer={null}
        destroyOnClose
      >
        <form onSubmit={submitEmail} style={{ marginTop: 16 }}>
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Alert
              type="info"
              message={<><strong>{emailModal?.customer_name}</strong> · {emailModal?.invoice_number} · {fmtINR(emailModal?.total_amount)}</>}
            />
            <div>
              <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Customer Email Address</Text>
              <Input
                type="email"
                required
                placeholder="customer@company.com"
                value={emailAddr}
                onChange={e => setEmailAddr(e.target.value)}
              />
              <Text type="secondary" style={{ fontSize: 12, marginTop: 4, display: 'block' }}>A professional GST invoice PDF will be sent to this address.</Text>
            </div>
            {sendMsgText && <Alert type={sendMsgType} message={sendMsgText} showIcon />}
            <Row justify="end">
              <Space>
                <Button onClick={() => setEmailModal(null)}>Cancel</Button>
                <Button
                  htmlType="submit"
                  icon={<MailOutlined />}
                  loading={sending}
                  style={{ background: '#16a34a', borderColor: '#16a34a', color: '#fff' }}
                >
                  {sending ? 'Sending…' : 'Send Invoice'}
                </Button>
              </Space>
            </Row>
          </Space>
        </form>
      </Modal>

      {showCreate && (
        <InvoiceCreateModal onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); load(); }} />
      )}
    </Space>
  );
}

function InvoiceCreateModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ customer_name: '', customer_gstin: '', customer_state: '' });
  const [items, setItems] = useState([{ service_type: 'SMS', description: '', quantity: 1, rate: 0 }]);
  const [saving, setSaving] = useState(false);

  const updateItem = (idx, field, val) => { const next = [...items]; next[idx] = { ...next[idx], [field]: val }; setItems(next); };
  const addItem = () => setItems([...items, { service_type: 'SMS', description: '', quantity: 1, rate: 0 }]);
  const removeItem = (idx) => { if (items.length > 1) setItems(items.filter((_, i) => i !== idx)); };

  const subtotal = items.reduce((s, it) => s + (parseFloat(it.quantity) || 0) * (parseFloat(it.rate) || 0), 0);
  const isIntra = form.customer_state?.toLowerCase() === 'telangana';
  const gstAmt = subtotal * 0.18;
  const cgst = isIntra ? gstAmt / 2 : 0;
  const sgst = isIntra ? gstAmt / 2 : 0;
  const igst = isIntra ? 0 : gstAmt;
  const total = subtotal + gstAmt;

  const handleSubmit = () => {
    setSaving(true);
    api.post('/accounting/sales-invoices', {
      ...form,
      items: items.map(it => ({ service_type: it.service_type, description: it.description, quantity: parseFloat(it.quantity) || 1, rate: parseFloat(it.rate) || 0 })),
    }).then(() => onCreated()).finally(() => setSaving(false));
  };

  return (
    <Modal
      title="New Sales Invoice"
      open
      onCancel={onClose}
      onOk={handleSubmit}
      okText={saving ? 'Saving…' : 'Create Invoice'}
      okButtonProps={{ loading: saving, style: brandBtn }}
      width={800}
      destroyOnClose
    >
      <Space direction="vertical" size="middle" style={{ width: '100%', marginTop: 12 }}>
        <Row gutter={16}>
          <Col span={8}>
            <div>
              <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Customer Name</Text>
              <Input required value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} />
            </div>
          </Col>
          <Col span={8}>
            <div>
              <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>GSTIN</Text>
              <Input style={{ fontFamily: 'monospace' }} value={form.customer_gstin} onChange={e => setForm({ ...form, customer_gstin: e.target.value })} placeholder="15-digit GSTIN" />
            </div>
          </Col>
          <Col span={8}>
            <div>
              <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>State</Text>
              <Input required value={form.customer_state} onChange={e => setForm({ ...form, customer_state: e.target.value })} placeholder="e.g. Telangana" />
            </div>
          </Col>
        </Row>

        <div>
          <Text strong style={{ fontSize: 12, textTransform: 'uppercase', color: '#555', display: 'block', marginBottom: 10 }}>Line Items</Text>
          <Row style={{ marginBottom: 6 }}>
            <Col span={5}><Text style={{ fontSize: 11, fontWeight: 700, color: '#888', textTransform: 'uppercase' }}>Service</Text></Col>
            <Col span={7}><Text style={{ fontSize: 11, fontWeight: 700, color: '#888', textTransform: 'uppercase' }}>Description</Text></Col>
            <Col span={4} style={{ textAlign: 'right' }}><Text style={{ fontSize: 11, fontWeight: 700, color: '#888', textTransform: 'uppercase' }}>Qty</Text></Col>
            <Col span={4} style={{ textAlign: 'right' }}><Text style={{ fontSize: 11, fontWeight: 700, color: '#888', textTransform: 'uppercase' }}>Rate (₹)</Text></Col>
            <Col span={3} style={{ textAlign: 'right' }}><Text style={{ fontSize: 11, fontWeight: 700, color: '#888', textTransform: 'uppercase' }}>Amount</Text></Col>
            <Col span={1} />
          </Row>
          <Space direction="vertical" size={6} style={{ width: '100%' }}>
            {items.map((item, idx) => (
              <Row key={idx} gutter={6} align="middle">
                <Col span={5}>
                  <select style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '4px 6px', fontSize: 12, width: '100%' }}
                    value={item.service_type} onChange={e => updateItem(idx, 'service_type', e.target.value)}>
                    {SERVICE_TYPES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </Col>
                <Col span={7}>
                  <input style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '4px 8px', fontSize: 12, width: '100%' }}
                    placeholder="Description" value={item.description} onChange={e => updateItem(idx, 'description', e.target.value)} />
                </Col>
                <Col span={4}>
                  <input type="number" min="0" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '4px 8px', fontSize: 12, width: '100%', textAlign: 'right' }}
                    value={item.quantity} onChange={e => updateItem(idx, 'quantity', e.target.value)} />
                </Col>
                <Col span={4}>
                  <input type="number" min="0" step="0.01" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '4px 8px', fontSize: 12, width: '100%', textAlign: 'right' }}
                    value={item.rate} onChange={e => updateItem(idx, 'rate', e.target.value)} />
                </Col>
                <Col span={3} style={{ textAlign: 'right' }}>
                  <Text style={{ fontSize: 13, fontWeight: 600 }}>{fmtINR((parseFloat(item.quantity) || 0) * (parseFloat(item.rate) || 0))}</Text>
                </Col>
                <Col span={1} style={{ textAlign: 'center' }}>
                  <Button type="text" size="small" danger disabled={items.length <= 1} onClick={() => removeItem(idx)}>✕</Button>
                </Col>
              </Row>
            ))}
          </Space>
          <Button type="link" style={{ color: BRAND, padding: '8px 0 0' }} onClick={addItem}>+ Add Item</Button>
        </div>

        <Card size="small" style={{ borderRadius: 8, background: '#f9fafb' }}>
          <Space direction="vertical" size={4} style={{ width: '100%' }}>
            <Row justify="space-between"><Col><Text>Subtotal (Taxable)</Text></Col><Col><Text strong>{fmtINR(subtotal)}</Text></Col></Row>
            {isIntra ? (
              <>
                <Row justify="space-between"><Col><Text>CGST @ 9%</Text></Col><Col><Text>{fmtINR(cgst)}</Text></Col></Row>
                <Row justify="space-between"><Col><Text>SGST @ 9%</Text></Col><Col><Text>{fmtINR(sgst)}</Text></Col></Row>
              </>
            ) : (
              <Row justify="space-between"><Col><Text>IGST @ 18%</Text></Col><Col><Text>{fmtINR(igst)}</Text></Col></Row>
            )}
            <Divider style={{ margin: '6px 0' }} />
            <Row justify="space-between"><Col><Text strong style={{ fontSize: 15 }}>Invoice Total</Text></Col><Col><Text strong style={{ fontSize: 15 }}>{fmtINR(total)}</Text></Col></Row>
          </Space>
        </Card>
      </Space>
    </Modal>
  );
}

/* ═══════════════════════════════════════════════
   Tab 8 — Bank Reconciliation
   ═══════════════════════════════════════════════ */
function BankReconciliation() {
  const [bankAccounts, setBankAccounts] = useState([]);
  const [bankAccountId, setBankAccountId] = useState('');
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [matchModal, setMatchModal] = useState(null);
  const [journalEntries, setJournalEntries] = useState([]);
  const [matchLoading, setMatchLoading] = useState(false);
  const [showAddTxn, setShowAddTxn] = useState(false);
  const [txnForm, setTxnForm] = useState({ txn_date: today(), description: '', reference: '', debit: '', credit: '', balance: '' });
  const [savingTxn, setSavingTxn] = useState(false);

  useEffect(() => {
    api.get('/accounting/bank-accounts').then(r => {
      setBankAccounts(r.data);
      if (r.data.length) setBankAccountId(String(r.data[0].id));
    });
  }, []);

  const load = useCallback(() => {
    if (!bankAccountId) return;
    setLoading(true);
    Promise.all([
      api.get('/accounting/bank-reconciliation-summary', { params: { bank_account_id: bankAccountId } }),
      api.get('/accounting/bank-transactions', { params: { bank_account_id: bankAccountId } }),
    ]).then(([sum, txn]) => {
      setSummary(sum.data);
      setTransactions(txn.data);
    }).finally(() => setLoading(false));
  }, [bankAccountId]);

  useEffect(() => { load(); }, [load]);

  const openMatch = (txn) => {
    setMatchModal(txn);
    setMatchLoading(true);
    api.get('/accounting/journal-entries', { params: { status: 'posted' } })
      .then(r => setJournalEntries(r.data))
      .finally(() => setMatchLoading(false));
  };

  const handleMatch = (txnId, journalEntryId) => {
    api.put(`/accounting/bank-transactions/${txnId}/reconcile`, { journal_id: journalEntryId })
      .then(() => { setMatchModal(null); load(); });
  };

  const handleUnmatch = (txnId) => {
    api.put(`/accounting/bank-transactions/${txnId}/unreconcile`).then(() => load());
  };

  const handleAddTxn = (e) => {
    e.preventDefault();
    setSavingTxn(true);
    api.post('/accounting/bank-transactions', { ...txnForm, bank_account_id: bankAccountId })
      .then(() => {
        setShowAddTxn(false);
        setTxnForm({ txn_date: today(), description: '', reference: '', debit: '', credit: '', balance: '' });
        load();
      })
      .finally(() => setSavingTxn(false));
  };

  const txnColumns = [
    {
      title: 'Date', dataIndex: 'txn_date', key: 'txn_date', width: 110,
      render: v => <Text type="secondary">{new Date(v).toLocaleDateString('en-IN')}</Text>
    },
    { title: 'Description', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: 'Reference', dataIndex: 'reference', key: 'reference', width: 120,
      render: v => <Text type="secondary">{v || '—'}</Text>
    },
    {
      title: 'Debit', dataIndex: 'debit', key: 'debit', align: 'right', width: 110,
      render: v => parseFloat(v) ? <Text style={{ color: '#1677ff', fontWeight: 600 }}>{fmtINR(v)}</Text> : ''
    },
    {
      title: 'Credit', dataIndex: 'credit', key: 'credit', align: 'right', width: 110,
      render: v => parseFloat(v) ? <Text style={{ color: '#ea580c', fontWeight: 600 }}>{fmtINR(v)}</Text> : ''
    },
    {
      title: 'Balance', dataIndex: 'balance', key: 'balance', align: 'right', width: 120,
      render: v => <Text strong>{fmtINR(v)}</Text>
    },
    {
      title: 'Status', key: 'status', width: 120,
      render: (_, r) => <StatusTag status={r.is_reconciled ? 'reconciled' : 'unreconciled'} />
    },
    {
      title: 'Action', key: 'action', width: 90,
      render: (_, r) => r.is_reconciled ? (
        <Button type="link" danger size="small" style={{ padding: 0 }} onClick={() => handleUnmatch(r.id)}>Unmatch</Button>
      ) : (
        <Button type="link" size="small" style={{ color: BRAND, padding: 0 }} onClick={() => openMatch(r)}>Match</Button>
      )
    },
  ];

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Card size="small" style={{ borderRadius: 12 }} className="no-print">
        <Space wrap align="end">
          <div>
            <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Bank Account</Text>
            <Select value={bankAccountId} onChange={setBankAccountId} style={{ width: 280 }} placeholder="Select bank account…">
              {bankAccounts.map(b => <Option key={b.id} value={String(b.id)}>{b.code} — {b.name}</Option>)}
            </Select>
          </div>
          <Button type="primary" icon={<PlusOutlined />} style={brandBtn} onClick={() => setShowAddTxn(true)}>
            Add Transaction
          </Button>
        </Space>
      </Card>

      {summary && (
        <Row gutter={[12, 12]}>
          <Col xs={12} lg={4}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Total Txns" value={summary.total} valueStyle={{ fontSize: 20 }} /></Card></Col>
          <Col xs={12} lg={4}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Reconciled" value={summary.reconciled} valueStyle={{ color: '#16a34a', fontSize: 20 }} /></Card></Col>
          <Col xs={12} lg={4}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Unreconciled" value={summary.unreconciled} valueStyle={{ color: '#ca8a04', fontSize: 20 }} /></Card></Col>
          <Col xs={12} lg={4}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Bank Balance" value={fmtINR(summary.bank_balance)} valueStyle={{ color: BRAND, fontSize: 18 }} /></Card></Col>
          <Col xs={12} lg={4}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Book Balance" value={fmtINR(summary.book_balance)} valueStyle={{ color: BRAND, fontSize: 18 }} /></Card></Col>
          <Col xs={12} lg={4}>
            <Card size="small" style={{ borderRadius: 12 }}>
              <Statistic
                title="Difference"
                value={fmtINR(Math.abs(summary.difference))}
                valueStyle={{ color: summary.difference === 0 ? '#16a34a' : '#dc2626', fontSize: 18 }}
                suffix={<Text type="secondary" style={{ fontSize: 11 }}>{summary.difference === 0 ? '✓ Matched' : 'Unmatched'}</Text>}
              />
            </Card>
          </Col>
        </Row>
      )}

      <Card size="small" style={{ borderRadius: 12 }}>
        <Table
          dataSource={transactions}
          columns={txnColumns}
          rowKey="id"
          loading={loading}
          size="small"
          pagination={{ pageSize: 25, showSizeChanger: false }}
          locale={{ emptyText: <Empty description="No bank transactions found" imageStyle={{ height: 48 }} /> }}
          rowClassName={r => !r.is_reconciled ? 'bank-unreconciled-row' : ''}
        />
      </Card>

      {/* Add Transaction Modal */}
      <Modal
        title="Add Bank Transaction"
        open={showAddTxn}
        onCancel={() => setShowAddTxn(false)}
        footer={null}
        destroyOnClose
      >
        <form onSubmit={handleAddTxn} style={{ marginTop: 16 }}>
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Row gutter={16}>
              <Col span={12}>
                <div>
                  <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Date</Text>
                  <input type="date" required style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13, width: '100%' }}
                    value={txnForm.txn_date} onChange={e => setTxnForm({ ...txnForm, txn_date: e.target.value })} />
                </div>
              </Col>
              <Col span={12}>
                <div>
                  <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Reference</Text>
                  <Input value={txnForm.reference} onChange={e => setTxnForm({ ...txnForm, reference: e.target.value })} />
                </div>
              </Col>
            </Row>
            <div>
              <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Description</Text>
              <Input required value={txnForm.description} onChange={e => setTxnForm({ ...txnForm, description: e.target.value })} />
            </div>
            <Row gutter={16}>
              <Col span={8}>
                <div>
                  <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Debit</Text>
                  <input type="number" min="0" step="0.01" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13, width: '100%', textAlign: 'right' }}
                    placeholder="0.00" value={txnForm.debit} onChange={e => setTxnForm({ ...txnForm, debit: e.target.value })} />
                </div>
              </Col>
              <Col span={8}>
                <div>
                  <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Credit</Text>
                  <input type="number" min="0" step="0.01" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13, width: '100%', textAlign: 'right' }}
                    placeholder="0.00" value={txnForm.credit} onChange={e => setTxnForm({ ...txnForm, credit: e.target.value })} />
                </div>
              </Col>
              <Col span={8}>
                <div>
                  <Text style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Balance</Text>
                  <input type="number" step="0.01" style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '5px 10px', fontSize: 13, width: '100%', textAlign: 'right' }}
                    placeholder="0.00" value={txnForm.balance} onChange={e => setTxnForm({ ...txnForm, balance: e.target.value })} />
                </div>
              </Col>
            </Row>
            <Row justify="end">
              <Space>
                <Button onClick={() => setShowAddTxn(false)}>Cancel</Button>
                <Button htmlType="submit" loading={savingTxn} style={brandBtn} type="primary">
                  {savingTxn ? 'Saving…' : 'Add Transaction'}
                </Button>
              </Space>
            </Row>
          </Space>
        </form>
      </Modal>

      {/* Match Journal Entry Modal */}
      <Modal
        title="Match Transaction"
        open={!!matchModal}
        onCancel={() => setMatchModal(null)}
        footer={null}
        destroyOnClose
      >
        <Space direction="vertical" size="middle" style={{ width: '100%', marginTop: 12 }}>
          {matchModal && (
            <Alert
              type="warning"
              message={<><strong>{matchModal.description}</strong><br /><Text type="secondary" style={{ fontSize: 12 }}>{new Date(matchModal.txn_date).toLocaleDateString('en-IN')} · {parseFloat(matchModal.debit) ? `Dr ${fmtINR(matchModal.debit)}` : `Cr ${fmtINR(matchModal.credit)}`}</Text></>}
            />
          )}
          <Text type="secondary">Select a journal entry to match against:</Text>
          {matchLoading ? (
            <div style={{ textAlign: 'center', padding: 24 }}><Spin /></div>
          ) : !journalEntries.length ? (
            <Empty description="No posted journal entries found" imageStyle={{ height: 40 }} />
          ) : (
            <div style={{ maxHeight: 320, overflowY: 'auto' }}>
              <Space direction="vertical" size={6} style={{ width: '100%' }}>
                {journalEntries.map(je => (
                  <Row key={je.id} justify="space-between" align="middle"
                    style={{ padding: '10px 12px', border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}>
                    <Col>
                      <Text strong style={{ fontSize: 13 }}>{je.entry_number}</Text>
                      <br />
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {je.narration} · {new Date(je.entry_date).toLocaleDateString('en-IN')} · {fmtINR(je.total_amount)}
                      </Text>
                    </Col>
                    <Col>
                      <Button size="small" type="primary" style={brandBtn} onClick={() => handleMatch(matchModal.id, je.id)}>
                        Match
                      </Button>
                    </Col>
                  </Row>
                ))}
              </Space>
            </div>
          )}
        </Space>
      </Modal>
    </Space>
  );
}

/* ═══════════════════════════════════════════════
   Main Component
   ═══════════════════════════════════════════════ */
const TAB_ITEMS = [
  {
    key: 'overview',
    label: <span><DashboardOutlined style={{ marginRight: 6 }} />Overview</span>,
  },
  {
    key: 'coa',
    label: <span><UnorderedListOutlined style={{ marginRight: 6 }} />Chart of Accounts</span>,
  },
  {
    key: 'journal',
    label: <span><FileTextOutlined style={{ marginRight: 6 }} />Journal Entries</span>,
  },
  {
    key: 'ledger',
    label: <span><ReadOutlined style={{ marginRight: 6 }} />General Ledger</span>,
  },
  {
    key: 'trial',
    label: <span><FileDoneOutlined style={{ marginRight: 6 }} />Trial Balance</span>,
  },
  {
    key: 'pnl',
    label: <span><LineChartOutlined style={{ marginRight: 6 }} />Profit &amp; Loss</span>,
  },
  {
    key: 'bs',
    label: <span><BankOutlined style={{ marginRight: 6 }} />Balance Sheet</span>,
  },
  {
    key: 'sales',
    label: <span><BookOutlined style={{ marginRight: 6 }} />Sales &amp; Invoicing</span>,
  },
  {
    key: 'bank',
    label: <span><SwapOutlined style={{ marginRight: 6 }} />Bank Reconciliation</span>,
  },
];

export default function Accounting() {
  const [tab, setTab] = useState('overview');

  const renderContent = () => {
    switch (tab) {
      case 'overview': return <AccountingOverview onTabChange={setTab} />;
      case 'coa':      return <ChartOfAccounts />;
      case 'journal':  return <JournalEntries />;
      case 'ledger':   return <GeneralLedger />;
      case 'trial':    return <TrialBalance />;
      case 'pnl':      return <ProfitLoss />;
      case 'bs':       return <BalanceSheet />;
      case 'sales':    return <SalesInvoicing />;
      case 'bank':     return <BankReconciliation />;
      default:         return null;
    }
  };

  return (
    <div style={{ marginTop: -8 }}>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>Accounting</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>
          Double-entry bookkeeping, financial statements &amp; GST invoicing
        </Text>
      </div>

      <style>{`
        .ant-tabs-tab { font-size: 13px !important; }
        .ant-tabs-tab.ant-tabs-tab-active .ant-tabs-tab-btn { color: ${BRAND} !important; }
        .ant-tabs-ink-bar { background: ${BRAND} !important; }
        .trial-group-header td { background: #f8fafc !important; }
        .trial-subtotal td { background: #fafafa !important; }
        .bank-unreconciled-row { background: #fefce8 !important; }
        @media print {
          .no-print { display: none !important; }
        }
      `}</style>

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={TAB_ITEMS}
        className="no-print"
        style={{ marginBottom: 0 }}
        tabBarStyle={{ marginBottom: 20 }}
      />

      {renderContent()}
    </div>
  );
}
