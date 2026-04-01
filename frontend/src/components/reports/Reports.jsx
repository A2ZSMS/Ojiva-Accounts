import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Table, Tabs, Statistic, Tag, Progress, Badge,
  Row, Col, Button, Space, Typography, Divider, DatePicker,
  Select, Tooltip, Alert, Empty, Spin, Segmented,
} from 'antd';
import {
  ArrowUpOutlined, ArrowDownOutlined, PrinterOutlined,
  ThunderboltOutlined, ReloadOutlined, TeamOutlined,
  DollarOutlined, RocketOutlined, SwapOutlined,
  BellOutlined, BookOutlined, CalendarOutlined,
  WarningOutlined, CheckCircleOutlined, ClockCircleOutlined,
  RiseOutlined, FallOutlined, BarChartOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../api';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

/* ─── UTILS ─────────────────────────────────────────────────── */
const inr  = (v, compact = false) => {
  const n = parseFloat(v) || 0;
  if (compact) {
    if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)}Cr`;
    if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)}L`;
    if (n >= 1e3) return `₹${(n / 1e3).toFixed(1)}K`;
    return `₹${n.toFixed(0)}`;
  }
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};
const fmt   = v => Number(v || 0).toLocaleString('en-IN');
const fmtDt = d => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' }) : '—';
const today = () => dayjs();
const fyStart = () => { const y = new Date(); return dayjs(`${y.getMonth() >= 3 ? y.getFullYear() : y.getFullYear() - 1}-04-01`); };

const STATUS_COLOR = {
  active: 'success', inactive: 'default', suspended: 'error',
  completed: 'success', cancelled: 'error', in_progress: 'processing',
  pending: 'warning', overdue: 'error', paid: 'success',
  draft: 'default', sent: 'processing', posted: 'success', reversed: 'purple',
  low_balance: 'warning', overdue_invoice: 'error',
};

/* ─── MINI BAR CHART (CSS) ────────────────────────────────── */
const BarChart = ({ data = [], valueKey, labelKey, color = '#0d9488', formatValue = v => v, maxItems = 10 }) => {
  if (!data.length) return <Empty description="No data" imageStyle={{ height: 40 }} />;
  const items = data.slice(0, maxItems);
  const max = Math.max(...items.map(d => parseFloat(d[valueKey]) || 0), 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {items.map((d, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Text style={{ width: 90, fontSize: 11, color: '#6b7280', textAlign: 'right', flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {d[labelKey]}
          </Text>
          <div style={{ flex: 1, background: '#f3f4f6', borderRadius: 4, height: 18, overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: 4, background: color,
              width: `${Math.max((parseFloat(d[valueKey]) / max) * 100, 2)}%`,
              transition: 'width 0.5s ease',
            }} />
          </div>
          <Text style={{ width: 80, fontSize: 11, fontWeight: 600, color: '#374151', textAlign: 'right', flexShrink: 0 }}>
            {formatValue(d[valueKey])}
          </Text>
        </div>
      ))}
    </div>
  );
};

/* ─── DONUT CHART (CSS conic-gradient) ──────────────────── */
const DonutChart = ({ data = [], valueKey, labelKey }) => {
  if (!data.length) return null;
  const colors = ['#0d9488','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#10b981','#f97316'];
  const total = data.reduce((s, d) => s + (parseFloat(d[valueKey]) || 0), 0);
  let cumPct = 0;
  const segs = data.map((d, i) => {
    const p = total ? (parseFloat(d[valueKey]) / total) * 100 : 0;
    const s = cumPct; cumPct += p;
    return { ...d, pct: p, start: s, color: colors[i % colors.length] };
  });
  const gradient = segs.map(s => `${s.color} ${s.start.toFixed(1)}% ${(s.start + s.pct).toFixed(1)}%`).join(', ');
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
      <div style={{
        width: 100, height: 100, borderRadius: '50%', flexShrink: 0,
        background: `conic-gradient(${gradient})`,
        boxShadow: 'inset 0 0 0 28px #fff',
      }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {segs.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: s.color, flexShrink: 0 }} />
            <Text style={{ fontSize: 12, color: '#6b7280' }}>{s[labelKey]}</Text>
            <Text style={{ fontSize: 12, fontWeight: 700, color: '#111827', marginLeft: 'auto' }}>{s.pct.toFixed(1)}%</Text>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ─── KPI STAT CARD ───────────────────────────────────────── */
const StatCard = ({ title, value, prefix, suffix, icon, color = '#0d9488', sub }) => (
  <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Statistic
        title={<Text style={{ fontSize: 12, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</Text>}
        value={value}
        prefix={prefix}
        suffix={suffix}
        valueStyle={{ fontSize: 22, fontWeight: 700, color }}
      />
      {icon && (
        <div style={{
          width: 40, height: 40, borderRadius: 10, background: `${color}18`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, color,
        }}>
          {icon}
        </div>
      )}
    </div>
    {sub && <Text style={{ fontSize: 11, color: '#9ca3af', marginTop: 4, display: 'block' }}>{sub}</Text>}
  </Card>
);

/* ─── SECTION HEADING ─────────────────────────────────────── */
const SectionHead = ({ title, extra }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
    <Text strong style={{ fontSize: 13, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</Text>
    {extra}
  </div>
);

/* ─── DATE RANGE PICKER FILTER ────────────────────────────── */
const RangeFilter = ({ value, onChange, onApply }) => (
  <Space wrap>
    <RangePicker
      value={value}
      onChange={onChange}
      format="DD MMM YYYY"
      allowClear={false}
      style={{ borderRadius: 8 }}
      presets={[
        { label: 'Last 7 days',  value: [dayjs().subtract(7, 'd'),  dayjs()] },
        { label: 'Last 30 days', value: [dayjs().subtract(30, 'd'), dayjs()] },
        { label: 'This Month',   value: [dayjs().startOf('month'),  dayjs()] },
        { label: 'This FY',      value: [fyStart(), dayjs()] },
      ]}
    />
    <Button type="primary" onClick={onApply}>Apply</Button>
  </Space>
);

/* ══════════════════════════════════════════════════════════ */
/*                     MAIN COMPONENT                         */
/* ══════════════════════════════════════════════════════════ */
export default function Reports() {
  const [activeTab, setActiveTab] = useState('executive');
  const [loading, setLoading]     = useState(false);

  /* date range state */
  const [range, setRange]     = useState([fyStart(), today()]);

  /* data states */
  const [exec, setExec]   = useState(null);
  const [daily, setDaily] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [custs, setCusts] = useState(null);
  const [fin, setFin]     = useState(null);
  const [onb, setOnb]     = useState(null);
  const [mig, setMig]     = useState(null);
  const [alrt, setAlrt]   = useState(null);
  const [acct, setAcct]   = useState(null);

  /* daily filter */
  const [dailyDate, setDailyDate] = useState(dayjs());
  /* monthly filter */
  const [mYear, setMYear]   = useState(dayjs().year());
  const [mMonth, setMMonth] = useState(dayjs().month() + 1);

  /* loaders */
  const load = useCallback(async (url, setter) => {
    setLoading(true);
    try { const r = await api.get(url); setter(r.data); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  const rangeStr = () => ({
    from: range[0].format('YYYY-MM-DD'),
    to:   range[1].format('YYYY-MM-DD'),
  });

  useEffect(() => { load('/reports/executive', setExec); }, []);

  useEffect(() => {
    if (activeTab === 'daily') load(`/reports/daily?date=${dailyDate.format('YYYY-MM-DD')}`, setDaily);
    if (activeTab === 'monthly') load(`/reports/monthly?year=${mYear}&month=${mMonth}`, setMonthly);
    if (activeTab === 'onboarding') load('/reports/onboarding', setOnb);
    if (activeTab === 'migration')  load('/reports/migration', setMig);
    if (activeTab === 'customers')  { const r = rangeStr(); load(`/reports/customers?from=${r.from}&to=${r.to}`, setCusts); }
    if (activeTab === 'financial')  { const r = rangeStr(); load(`/reports/financial?from=${r.from}&to=${r.to}`, setFin); }
    if (activeTab === 'alerts')     { const r = rangeStr(); load(`/reports/alerts?from=${r.from}&to=${r.to}`, setAlrt); }
    if (activeTab === 'accounting') { const r = rangeStr(); load(`/reports/accounting-summary?from=${r.from}&to=${r.to}`, setAcct); }
  }, [activeTab]);

  const applyRange = (endpoint, setter) => {
    const r = rangeStr();
    load(`${endpoint}?from=${r.from}&to=${r.to}`, setter);
  };

  const [triggering, setTrigger] = useState(false);
  const triggerMake = async () => {
    setTrigger(true);
    try { await api.post('/reports/trigger-make'); alert('Report sent to Make.com!'); }
    catch (err) { alert(err.response?.data?.error || 'Failed'); }
    finally { setTrigger(false); }
  };

  /* ─ Table column helpers ─ */
  const col = (title, dataIndex, opts = {}) => ({
    title, dataIndex, key: dataIndex, align: 'left', ...opts,
  });

  /* ─── TAB ITEMS ─────────────────────────────────────────── */
  const tabItems = [
    /* ════════════ EXECUTIVE ════════════ */
    {
      key: 'executive',
      label: <Space><BarChartOutlined />Executive</Space>,
      children: exec ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Customers */}
          <div>
            <SectionHead title="👥 Customer Overview" />
            <Row gutter={[16, 16]}>
              <Col xs={12} sm={8} lg={4}><StatCard title="Total Customers" value={exec.customers?.total} icon={<TeamOutlined />} /></Col>
              <Col xs={12} sm={8} lg={4}><StatCard title="Active" value={exec.customers?.active} color="#10b981" icon={<CheckCircleOutlined />} /></Col>
              <Col xs={12} sm={8} lg={4}><StatCard title="Inactive" value={exec.customers?.inactive} color="#6b7280" icon={<ClockCircleOutlined />} /></Col>
              <Col xs={12} sm={8} lg={4}><StatCard title="Suspended" value={exec.customers?.suspended} color="#ef4444" icon={<WarningOutlined />} /></Col>
              <Col xs={12} sm={8} lg={4}><StatCard title="New (30 Days)" value={exec.customers?.new_30d} color="#0d9488" icon={<ArrowUpOutlined />} /></Col>
              <Col xs={12} sm={8} lg={4}><StatCard title="Total Wallet" value={inr(exec.customers?.total_wallet_balance, true)} color="#3b82f6" icon={<DollarOutlined />} /></Col>
            </Row>
          </div>

          {/* Financial */}
          <div>
            <SectionHead title="💰 Financial Snapshot" />
            <Row gutter={[16, 16]}>
              <Col xs={12} sm={8} lg={5}><StatCard title="Revenue MTD" value={inr(exec.transactions?.revenue_mtd, true)} color="#10b981" icon={<RiseOutlined />} /></Col>
              <Col xs={12} sm={8} lg={5}><StatCard title="Revenue FY" value={inr(exec.transactions?.revenue_fy, true)} color="#0d9488" icon={<BarChartOutlined />} /></Col>
              <Col xs={12} sm={8} lg={5}><StatCard title="Outstanding Dues" value={inr(exec.invoices?.outstanding, true)} color="#ef4444" icon={<FallOutlined />} /></Col>
              <Col xs={12} sm={8} lg={5}><StatCard title="Overdue Invoices" value={exec.invoices?.overdue} color="#ef4444" icon={<WarningOutlined />} /></Col>
              <Col xs={12} sm={8} lg={4}><StatCard title="Low Balance" value={exec.wallet?.low_balance_count} color="#f59e0b" icon={<FallOutlined />} /></Col>
            </Row>
          </div>

          {/* Ops */}
          <div>
            <SectionHead title="🔧 Operations" />
            <Row gutter={[16, 16]}>
              <Col xs={12} sm={6}>
                <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                  <Statistic title="Invoice Status" value="" />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                    {[['Paid', exec.invoices?.paid, 'success'], ['Pending', exec.invoices?.pending, 'warning'], ['Overdue', exec.invoices?.overdue, 'error']].map(([l, v, s]) => (
                      <div key={l} style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Badge status={s} text={l} />
                        <Text strong>{fmt(v)}</Text>
                      </div>
                    ))}
                  </div>
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                  <Text type="secondary" style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Onboarding</Text>
                  <div style={{ marginTop: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={{ fontSize: 12 }}>Completed</Text><Text strong style={{ color: '#10b981' }}>{fmt(exec.onboarding?.completed)}</Text>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                      <Text style={{ fontSize: 12 }}>In Progress</Text><Text strong style={{ color: '#3b82f6' }}>{fmt(exec.onboarding?.in_progress)}</Text>
                    </div>
                    <Progress percent={exec.onboarding?.total ? Math.round(exec.onboarding.completed / exec.onboarding.total * 100) : 0}
                      strokeColor="#0d9488" size="small" />
                  </div>
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                  <Text type="secondary" style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Migration</Text>
                  <div style={{ marginTop: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={{ fontSize: 12 }}>Completed</Text><Text strong style={{ color: '#10b981' }}>{fmt(exec.migration?.completed)}</Text>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                      <Text style={{ fontSize: 12 }}>In Progress</Text><Text strong style={{ color: '#8b5cf6' }}>{fmt(exec.migration?.in_progress)}</Text>
                    </div>
                    <Progress percent={exec.migration?.total ? Math.round(exec.migration.completed / exec.migration.total * 100) : 0}
                      strokeColor="#8b5cf6" size="small" />
                  </div>
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                  <Text type="secondary" style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Alerts (30 days)</Text>
                  <div style={{ marginTop: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={{ fontSize: 12 }}>Total</Text><Text strong>{fmt(exec.alerts?.total)}</Text>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={{ fontSize: 12 }}>Unread</Text><Text strong style={{ color: '#ef4444' }}>{fmt(exec.alerts?.unread)}</Text>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 12 }}>GST Sales MTD</Text><Text strong style={{ color: '#0d9488' }}>{inr(exec.accounting?.sales_mtd, true)}</Text>
                    </div>
                  </div>
                </Card>
              </Col>
            </Row>
          </div>
        </div>
      ) : <Spin />,
    },

    /* ════════════ DAILY ════════════ */
    {
      key: 'daily',
      label: <Space><CalendarOutlined />Daily</Space>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Space>
            <DatePicker value={dailyDate} onChange={v => setDailyDate(v || dayjs())} format="DD MMM YYYY" allowClear={false} />
            <Button icon={<ReloadOutlined />} onClick={() => load(`/reports/daily?date=${dailyDate.format('YYYY-MM-DD')}`, setDaily)}>Refresh</Button>
          </Space>
          {daily && (<>
            <Row gutter={[16, 16]}>
              <Col xs={12} sm={6}><StatCard title="Payments Received" value={inr(daily.payments_received?.total, true)} color="#10b981" icon={<ArrowUpOutlined />} sub={`${daily.payments_received?.count} transactions`} /></Col>
              <Col xs={12} sm={6}><StatCard title="New Customers" value={daily.new_customers?.count} color="#0d9488" icon={<TeamOutlined />} /></Col>
              <Col xs={12} sm={6}><StatCard title="Low Balance" value={daily.low_balance?.count} color="#f59e0b" icon={<WarningOutlined />} /></Col>
              <Col xs={12} sm={6}><StatCard title="Overdue Invoices" value={daily.overdue_invoices?.count} color="#ef4444" icon={<FallOutlined />} /></Col>
            </Row>

            {daily.payments_received?.records?.filter(r => ['top_up','invoice_payment','partial_payment'].includes(r.type)).length > 0 && (
              <Card title={<Space><DollarOutlined style={{ color: '#10b981' }} /><span>Payments Today</span></Space>} bordered={false}>
                <Table size="small" pagination={false} rowKey="id"
                  dataSource={daily.payments_received.records.filter(r => ['top_up','invoice_payment','partial_payment'].includes(r.type))}
                  columns={[
                    col('Customer', 'company_name', { render: v => <Text strong>{v}</Text> }),
                    col('Type', 'type', { render: v => <Tag color="blue">{v}</Tag> }),
                    col('Amount', 'amount', { align: 'right', render: v => <Text strong style={{ color: '#10b981' }}>{inr(v)}</Text> }),
                    col('Mode', 'payment_mode'),
                    col('Time', 'created_at', { render: v => new Date(v).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) }),
                  ]}
                />
              </Card>
            )}

            {daily.low_balance?.records?.length > 0 && (
              <Card title={<Space><WarningOutlined style={{ color: '#f59e0b' }} /><span>Low Balance Customers</span></Space>} bordered={false}>
                <Table size="small" pagination={false} rowKey="customer_id"
                  dataSource={daily.low_balance.records}
                  columns={[
                    col('Customer', 'company_name', { render: v => <Text strong>{v}</Text> }),
                    col('Balance', 'current_balance', { align: 'right', render: v => <Text style={{ color: '#ef4444' }} strong>{inr(v)}</Text> }),
                    col('Threshold', 'balance_threshold', { align: 'right', render: v => inr(v) }),
                    col('Sales Rep', 'sales_rep_name'),
                  ]}
                />
              </Card>
            )}

            {daily.overdue_invoices?.records?.length > 0 && (
              <Card title={<Space><WarningOutlined style={{ color: '#ef4444' }} /><span>Overdue Invoices</span></Space>} bordered={false}>
                <Table size="small" pagination={false} rowKey="id"
                  dataSource={daily.overdue_invoices.records}
                  columns={[
                    col('Customer', 'company_name', { render: v => <Text strong>{v}</Text> }),
                    col('Invoice #', 'invoice_number', { render: v => <Text code>{v}</Text> }),
                    col('Amount', 'amount', { align: 'right', render: v => inr(v) }),
                    col('Pending', 'amount', { align: 'right', render: (v, row) => <Text strong style={{ color: '#ef4444' }}>{inr(v - row.paid_amount)}</Text> }),
                    col('Due Date', 'due_date', { render: v => <Text style={{ color: '#ef4444' }}>{fmtDt(v)}</Text> }),
                  ]}
                />
              </Card>
            )}
          </>)}
        </div>
      ),
    },

    /* ════════════ MONTHLY ════════════ */
    {
      key: 'monthly',
      label: <Space><CalendarOutlined />Monthly</Space>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Space>
            <Select value={mMonth} onChange={v => setMMonth(v)} style={{ width: 100 }}
              options={['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m,i) => ({ value: i+1, label: m }))} />
            <Select value={mYear} onChange={v => setMYear(v)} style={{ width: 90 }}
              options={[2024,2025,2026].map(y => ({ value: y, label: y }))} />
            <Button icon={<ReloadOutlined />} onClick={() => load(`/reports/monthly?year=${mYear}&month=${mMonth}`, setMonthly)}>Load</Button>
          </Space>
          {monthly && (
            <Row gutter={[16, 16]}>
              <Col xs={12} sm={6}><StatCard title="Revenue Collected" value={inr(monthly.revenue?.collected, true)} color="#0d9488" icon={<DollarOutlined />} sub={`${monthly.revenue?.payment_count} payments`} /></Col>
              <Col xs={12} sm={6}><StatCard title="New Customers" value={monthly.new_customers} icon={<TeamOutlined />} /></Col>
              <Col span={24}>
                <Card title="Service-wise Customer Distribution" bordered={false}>
                  <BarChart data={monthly.service_breakdown} valueKey="total" labelKey="service_type" formatValue={v => `${v} customers`} />
                </Card>
              </Col>
            </Row>
          )}
        </div>
      ),
    },

    /* ════════════ CUSTOMERS ════════════ */
    {
      key: 'customers',
      label: <Space><TeamOutlined />Customers</Space>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Card bordered={false}>
            <RangeFilter value={range} onChange={v => v && setRange(v)} onApply={() => applyRange('/reports/customers', setCusts)} />
          </Card>
          {custs && (
            <>
              <Row gutter={[16, 16]}>
                <Col xs={24} lg={10}>
                  <Card title="Customer Status" bordered={false}>
                    <DonutChart data={custs.status_breakdown} valueKey="count" labelKey="status" />
                    <Divider style={{ margin: '12px 0' }} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {custs.status_breakdown?.map(s => (
                        <div key={s.status} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Badge status={STATUS_COLOR[s.status] || 'default'} text={<Text style={{ textTransform: 'capitalize' }}>{s.status}</Text>} />
                          <Space size={8}>
                            <Text strong>{fmt(s.count)}</Text>
                            <Text type="secondary" style={{ fontSize: 11 }}>{s.pct}%</Text>
                          </Space>
                        </div>
                      ))}
                    </div>
                  </Card>
                </Col>
                <Col xs={24} lg={14}>
                  <Card title="Service-wise Distribution" bordered={false}>
                    <BarChart data={custs.service_breakdown} valueKey="customers" labelKey="service_type" formatValue={v => `${v} customers`} color="#3b82f6" />
                  </Card>
                </Col>
              </Row>

              <Card title="🏆 Sales Rep Performance" bordered={false}>
                <Table size="small" pagination={false} rowKey="sales_rep"
                  dataSource={custs.sales_rep_performance}
                  columns={[
                    col('Sales Rep', 'sales_rep', { render: v => <Text strong>{v}</Text> }),
                    col('Total Customers', 'total_customers', { align: 'right', render: v => <Text strong>{fmt(v)}</Text> }),
                    col('Active', 'active_customers', { align: 'right', render: v => <Text style={{ color: '#10b981' }} strong>{fmt(v)}</Text> }),
                    col('New (30d)', 'new_30d', { align: 'right', render: v => <Tag color="blue">{v}</Tag> }),
                    col('Wallet Managed', 'wallet_managed', { align: 'right', render: v => <Text strong style={{ color: '#0d9488' }}>{inr(v)}</Text> }),
                  ]}
                />
              </Card>

              <Row gutter={[16, 16]}>
                <Col xs={24} lg={14}>
                  <Card title="Monthly Acquisition (Last 12 Months)" bordered={false}>
                    <BarChart data={custs.monthly_acquisition} valueKey="new_customers" labelKey="month" formatValue={v => `${v} new`} maxItems={12} />
                  </Card>
                </Col>
                <Col xs={24} lg={10}>
                  <Card title="💳 Top Customers by Balance" bordered={false}>
                    <Table size="small" pagination={false} rowKey="customer_id"
                      dataSource={custs.top_by_balance}
                      columns={[
                        col('Company', 'company_name', { render: v => <Text strong style={{ fontSize: 12 }}>{v}</Text> }),
                        col('Status', 'status', { render: v => <Badge status={STATUS_COLOR[v] || 'default'} text={v} /> }),
                        col('Balance', 'current_balance', { align: 'right', render: v => <Text strong style={{ color: '#0d9488', fontSize: 12 }}>{inr(v)}</Text> }),
                      ]}
                    />
                  </Card>
                </Col>
              </Row>
            </>
          )}
        </div>
      ),
    },

    /* ════════════ FINANCIAL ════════════ */
    {
      key: 'financial',
      label: <Space><DollarOutlined />Financial</Space>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Card bordered={false}>
            <RangeFilter value={range} onChange={v => v && setRange(v)} onApply={() => applyRange('/reports/financial', setFin)} />
          </Card>
          {fin && (
            <>
              <Row gutter={[16, 16]}>
                <Col xs={12} sm={8} lg={5}><StatCard title="Total Collected" value={inr(fin.summary?.total_collected, true)} color="#10b981" icon={<ArrowUpOutlined />} /></Col>
                <Col xs={12} sm={8} lg={5}><StatCard title="Total Charged" value={inr(fin.summary?.total_charged, true)} color="#6b7280" icon={<ArrowDownOutlined />} /></Col>
                <Col xs={12} sm={8} lg={4}><StatCard title="Transactions" value={fmt(fin.summary?.total_txns)} icon={<BarChartOutlined />} /></Col>
                <Col xs={12} sm={8} lg={5}><StatCard title="Live Wallet Balance" value={inr(fin.summary?.live_wallet_balance, true)} color="#0d9488" icon={<DollarOutlined />} /></Col>
                <Col xs={12} sm={8} lg={5}><StatCard title="Outstanding Dues" value={inr(fin.summary?.outstanding_dues, true)} color="#ef4444" icon={<WarningOutlined />} /></Col>
              </Row>

              <Card title="Monthly Collections Trend (12 months)" bordered={false}>
                <BarChart data={fin.monthly_collections} valueKey="collected" labelKey="month" formatValue={v => inr(v, true)} color="#10b981" maxItems={12} />
              </Card>

              <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>
                  <Card title="Invoice Aging Analysis" bordered={false}>
                    {fin.aging_buckets && [
                      { label: 'Current (not due)', count: fin.aging_buckets.current, amt: fin.aging_buckets.amt_current, color: '#10b981', status: 'success' },
                      { label: '1–30 Days Overdue', count: fin.aging_buckets.overdue_1_30, amt: fin.aging_buckets.amt_1_30, color: '#f59e0b', status: 'warning' },
                      { label: '31–60 Days Overdue', count: fin.aging_buckets.overdue_31_60, amt: fin.aging_buckets.amt_31_60, color: '#f97316', status: 'warning' },
                      { label: '60+ Days Overdue', count: fin.aging_buckets.overdue_60_plus, amt: fin.aging_buckets.amt_60_plus, color: '#ef4444', status: 'error' },
                    ].map(({ label, count, amt, color, status }) => (
                      <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: '#fafafa', borderRadius: 8, marginBottom: 8 }}>
                        <div>
                          <Badge status={status} text={<Text style={{ fontSize: 12 }}>{label}</Text>} />
                          <Text type="secondary" style={{ fontSize: 11, marginLeft: 16 }}>{fmt(count)} invoices</Text>
                        </div>
                        <Text strong style={{ color, fontSize: 13 }}>{inr(amt)}</Text>
                      </div>
                    ))}
                  </Card>
                </Col>
                <Col xs={24} lg={12}>
                  <Card title="Payment Mode Breakdown" bordered={false}>
                    <BarChart data={fin.payment_modes} valueKey="total" labelKey="mode" formatValue={v => inr(v, true)} color="#6366f1" />
                  </Card>
                </Col>
              </Row>

              <Card title="🏆 Top Payers in Period" bordered={false}>
                <Table size="small" pagination={false} rowKey="customer_id"
                  dataSource={fin.top_payers}
                  columns={[
                    col('Customer', 'company_name', { render: v => <Text strong>{v}</Text> }),
                    col('ID', 'customer_id', { render: v => <Text code style={{ fontSize: 11 }}>{v}</Text> }),
                    col('Amount Paid', 'paid', { align: 'right', render: v => <Text strong style={{ color: '#10b981' }}>{inr(v)}</Text> }),
                    col('Transactions', 'txn_count', { align: 'right', render: v => fmt(v) }),
                    col('Current Balance', 'current_balance', { align: 'right', render: v => inr(v) }),
                  ]}
                />
              </Card>

              {fin.low_balance_customers?.length > 0 && (
                <Card title={<Space><WarningOutlined style={{ color: '#f59e0b' }} /><span>Low Balance Customers</span></Space>} bordered={false}>
                  <Table size="small" pagination={false} rowKey="customer_id"
                    dataSource={fin.low_balance_customers}
                    columns={[
                      col('Customer', 'company_name', { render: v => <Text strong>{v}</Text> }),
                      col('Balance', 'current_balance', { align: 'right', render: v => <Text style={{ color: '#ef4444' }} strong>{inr(v)}</Text> }),
                      col('Threshold', 'balance_threshold', { align: 'right', render: v => inr(v) }),
                      col('% of Threshold', 'pct_of_threshold', { align: 'right', render: v => <Tag color={v < 50 ? 'red' : 'orange'}>{v}%</Tag> }),
                      col('Sales Rep', 'sales_rep'),
                    ]}
                  />
                </Card>
              )}

              {fin.overdue_invoices?.length > 0 && (
                <Card title={<Space><WarningOutlined style={{ color: '#ef4444' }} /><span>Overdue Invoices Detail</span></Space>} bordered={false}>
                  <Table size="small" pagination={false} rowKey="invoice_number"
                    dataSource={fin.overdue_invoices}
                    columns={[
                      col('Invoice #', 'invoice_number', { render: v => <Text code>{v}</Text> }),
                      col('Customer', 'company_name', { render: v => <Text strong>{v}</Text> }),
                      col('Amount', 'amount', { align: 'right', render: v => inr(v) }),
                      col('Pending', 'pending', { align: 'right', render: v => <Text strong style={{ color: '#ef4444' }}>{inr(v)}</Text> }),
                      col('Due Date', 'due_date', { render: v => fmtDt(v) }),
                      col('Days Overdue', 'days_overdue', { align: 'right', render: v => <Tag color={v > 60 ? 'red' : v > 30 ? 'orange' : 'gold'}>{v}d</Tag> }),
                    ]}
                  />
                </Card>
              )}
            </>
          )}
        </div>
      ),
    },

    /* ════════════ ONBOARDING ════════════ */
    {
      key: 'onboarding',
      label: <Space><RocketOutlined />Onboarding</Space>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => load('/reports/onboarding', setOnb)}>Refresh</Button>
          </Space>
          {onb && (
            <>
              <Row gutter={[16, 16]}>
                <Col xs={12} sm={6}><StatCard title="Total Records" value={onb.totals?.total} icon={<BarChartOutlined />} /></Col>
                <Col xs={12} sm={6}><StatCard title="Completed" value={onb.totals?.completed} color="#10b981" icon={<CheckCircleOutlined />} /></Col>
                <Col xs={12} sm={6}><StatCard title="In Progress" value={onb.totals?.total - onb.totals?.completed} color="#3b82f6" icon={<ClockCircleOutlined />} /></Col>
                <Col xs={12} sm={6}><StatCard title="Completion Rate" value={`${onb.totals?.completion_rate}%`} color="#0d9488" icon={<RiseOutlined />} /></Col>
              </Row>

              <Row gutter={[16, 16]}>
                <Col xs={24} lg={10}>
                  <Card title="Stage Funnel" bordered={false}>
                    <BarChart data={onb.stage_funnel} valueKey="count" labelKey="stage" formatValue={v => fmt(v)} color="#3b82f6" />
                    <Divider style={{ margin: '12px 0' }} />
                    {onb.stage_funnel?.map(s => (
                      <div key={s.stage} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <Badge status={STATUS_COLOR[s.stage] || 'default'} text={<Text style={{ textTransform: 'capitalize' }}>{s.stage}</Text>} />
                        <Space><Text strong>{fmt(s.count)}</Text><Text type="secondary" style={{ fontSize: 11 }}>{s.pct}%</Text></Space>
                      </div>
                    ))}
                  </Card>
                </Col>
                <Col xs={24} lg={14}>
                  <Card title="Service-wise Completion" bordered={false}>
                    {onb.service_breakdown?.map(s => (
                      <div key={s.service_type} style={{ marginBottom: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <Text strong style={{ fontSize: 13 }}>{s.service_type}</Text>
                          <Text type="secondary" style={{ fontSize: 11 }}>{fmt(s.completed)}/{fmt(s.total)} completed</Text>
                        </div>
                        <Progress percent={parseFloat(s.completion_rate) || 0} strokeColor="#0d9488" size="small"
                          format={p => <Text style={{ fontSize: 11 }}>{p}%</Text>} />
                        <Text type="secondary" style={{ fontSize: 11 }}>{s.in_progress} in progress</Text>
                      </div>
                    ))}
                  </Card>
                </Col>
              </Row>

              <Card title="👤 Team Workload" bordered={false}>
                <Table size="small" pagination={false} rowKey="assignee"
                  dataSource={onb.assignee_workload}
                  columns={[
                    col('Team Member', 'assignee', { render: v => <Text strong>{v}</Text> }),
                    col('Total', 'total', { align: 'right', render: v => fmt(v) }),
                    col('Active', 'active', { align: 'right', render: v => <Text style={{ color: '#3b82f6' }} strong>{fmt(v)}</Text> }),
                    col('Completed', 'completed', { align: 'right', render: v => <Text style={{ color: '#10b981' }} strong>{fmt(v)}</Text> }),
                  ]}
                />
              </Card>

              {onb.stuck_records?.length > 0 && (
                <Card title={<Space><WarningOutlined style={{ color: '#f59e0b' }} /><span>Stuck Records (30+ days)</span></Space>} bordered={false}>
                  <Table size="small" pagination={false} rowKey="id"
                    dataSource={onb.stuck_records}
                    columns={[
                      col('Customer', 'company_name', { render: v => <Text strong>{v}</Text> }),
                      col('Service', 'service_type'),
                      col('Stage', 'stage', { render: v => <Tag color={STATUS_COLOR[v]}>{v}</Tag> }),
                      col('Days Elapsed', 'days_in_stage', { align: 'right', render: v => <Tag color={v > 60 ? 'red' : 'orange'}>{v}d</Tag> }),
                      col('Assigned To', 'assigned_to'),
                    ]}
                  />
                </Card>
              )}

              <Card title="✅ Recent Completions" bordered={false}>
                <Table size="small" pagination={false} rowKey="id"
                  dataSource={onb.recent_completions}
                  columns={[
                    col('Customer', 'company_name', { render: v => <Text strong>{v}</Text> }),
                    col('Service', 'service_type'),
                    col('Days Taken', 'days_taken', { align: 'right', render: v => <Tag color={v > 30 ? 'orange' : 'success'}>{v}d</Tag> }),
                    col('Handled By', 'assigned_to'),
                    col('Completed', 'completed_at', { render: v => fmtDt(v) }),
                  ]}
                />
              </Card>
            </>
          )}
        </div>
      ),
    },

    /* ════════════ MIGRATION ════════════ */
    {
      key: 'migration',
      label: <Space><SwapOutlined />Migration</Space>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => load('/reports/migration', setMig)}>Refresh</Button>
          </Space>
          {mig && (
            <>
              <Row gutter={[16, 16]}>
                <Col xs={12} sm={6}><StatCard title="Total Migrations" value={fmt(mig.totals?.total)} icon={<SwapOutlined />} /></Col>
                <Col xs={12} sm={6}><StatCard title="Completed" value={fmt(mig.totals?.completed)} color="#10b981" icon={<CheckCircleOutlined />} /></Col>
                <Col xs={12} sm={6}><StatCard title="In Progress" value={fmt(mig.totals?.in_progress)} color="#8b5cf6" icon={<ClockCircleOutlined />} /></Col>
                <Col xs={12} sm={6}><StatCard title="Completion Rate" value={`${mig.totals?.completion_rate}%`} color="#0d9488" icon={<RiseOutlined />} /></Col>
              </Row>

              <Row gutter={[16, 16]}>
                <Col xs={24} lg={10}>
                  <Card title="Stage Funnel" bordered={false}>
                    <BarChart data={mig.stage_funnel} valueKey="count" labelKey="stage" formatValue={v => fmt(v)} color="#8b5cf6" />
                  </Card>
                </Col>
                <Col xs={24} lg={14}>
                  <Card title="Service-wise Completion" bordered={false}>
                    {mig.service_breakdown?.map(s => (
                      <div key={s.service_type} style={{ marginBottom: 14 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <Text strong style={{ fontSize: 13 }}>{s.service_type}</Text>
                          <Text type="secondary" style={{ fontSize: 11 }}>{fmt(s.completed)}/{fmt(s.total)}</Text>
                        </div>
                        <Progress percent={parseFloat(s.completion_rate) || 0} strokeColor="#8b5cf6" size="small" />
                      </div>
                    ))}
                  </Card>
                </Col>
              </Row>

              <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>
                  <Card title="🏭 Vendor-wise Migration Stats" bordered={false}>
                    <Table size="small" pagination={false} rowKey="vendor"
                      dataSource={mig.vendor_breakdown}
                      columns={[
                        col('Vendor', 'vendor', { render: v => <Text strong>{v}</Text> }),
                        col('Total', 'migrations', { align: 'right', render: v => fmt(v) }),
                        col('Completed', 'completed', { align: 'right', render: v => <Text style={{ color: '#10b981' }} strong>{fmt(v)}</Text> }),
                        col('Success %', 'success_rate', { align: 'right', render: v => <Tag color={v >= 70 ? 'success' : v >= 40 ? 'warning' : 'error'}>{v}%</Tag> }),
                      ]}
                    />
                  </Card>
                </Col>
                <Col xs={24} lg={12}>
                  <Card title="Monthly Trend" bordered={false}>
                    <BarChart data={mig.monthly_trend} valueKey="started" labelKey="month" formatValue={v => `${v} started`} color="#8b5cf6" maxItems={12} />
                  </Card>
                </Col>
              </Row>

              <Card title="👤 Team Workload" bordered={false}>
                <Table size="small" pagination={false} rowKey="assignee"
                  dataSource={mig.assignee_workload}
                  columns={[
                    col('Team Member', 'assignee', { render: v => <Text strong>{v}</Text> }),
                    col('Total', 'total', { align: 'right' }),
                    col('Active', 'active', { align: 'right', render: v => <Text style={{ color: '#8b5cf6' }} strong>{fmt(v)}</Text> }),
                    col('Completed', 'completed', { align: 'right', render: v => <Text style={{ color: '#10b981' }} strong>{fmt(v)}</Text> }),
                    col('Avg Days', 'avg_days', { align: 'right', render: v => v ? `${v}d` : '—' }),
                  ]}
                />
              </Card>
            </>
          )}
        </div>
      ),
    },

    /* ════════════ ALERTS ════════════ */
    {
      key: 'alerts',
      label: <Space><BellOutlined />Alerts</Space>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Card bordered={false}>
            <RangeFilter value={range} onChange={v => v && setRange(v)} onApply={() => applyRange('/reports/alerts', setAlrt)} />
          </Card>
          {alrt && (
            <>
              <Row gutter={[16, 16]}>
                <Col xs={12} sm={8} lg={5}><StatCard title="Total Alerts" value={fmt(alrt.summary?.total)} icon={<BellOutlined />} /></Col>
                <Col xs={12} sm={8} lg={4}><StatCard title="Unread" value={fmt(alrt.summary?.unread)} color="#ef4444" icon={<WarningOutlined />} /></Col>
                <Col xs={12} sm={8} lg={4}><StatCard title="Read" value={fmt(alrt.summary?.read)} color="#10b981" icon={<CheckCircleOutlined />} /></Col>
                <Col xs={12} sm={8} lg={5}><StatCard title="Affected Customers" value={fmt(alrt.summary?.affected_customers)} color="#f59e0b" icon={<TeamOutlined />} /></Col>
                <Col xs={12} sm={8} lg={6}><StatCard title="Read Rate" value={`${alrt.summary?.read_rate}%`} color="#0d9488" icon={<RiseOutlined />} /></Col>
              </Row>

              <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>
                  <Card title="Alert Type Breakdown" bordered={false}>
                    <BarChart data={alrt.type_breakdown} valueKey="count" labelKey="type" formatValue={v => fmt(v)} color="#f59e0b" />
                    <Divider style={{ margin: '12px 0' }} />
                    {alrt.type_breakdown?.map(t => (
                      <div key={t.type} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <Space><Tag>{t.type?.replace('_', ' ')}</Tag><Text type="secondary" style={{ fontSize: 11, color: '#ef4444' }}>{t.unread} unread</Text></Space>
                        <Text type="secondary" style={{ fontSize: 11 }}>{t.pct}%</Text>
                      </div>
                    ))}
                  </Card>
                </Col>
                <Col xs={24} lg={12}>
                  <Card title="Daily Alert Trend" bordered={false}>
                    <BarChart data={alrt.daily_trend} valueKey="total" labelKey="day" formatValue={v => fmt(v)} color="#ef4444" maxItems={14} />
                  </Card>
                </Col>
              </Row>

              <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>
                  <Card title="🏢 Top Customers with Alerts" bordered={false}>
                    <Table size="small" pagination={false} rowKey="customer_id"
                      dataSource={alrt.top_customers}
                      columns={[
                        col('Customer', 'company_name', { render: v => <Text strong>{v}</Text> }),
                        col('Total', 'alert_count', { align: 'right', render: v => <Text strong>{fmt(v)}</Text> }),
                        col('Unread', 'unread_count', { align: 'right', render: v => v > 0 ? <Tag color="red">{v}</Tag> : <Text type="secondary">0</Text> }),
                        col('Last Alert', 'last_alert', { render: v => fmtDt(v) }),
                      ]}
                    />
                  </Card>
                </Col>
                <Col xs={24} lg={12}>
                  <Card title="👤 Unread by User" bordered={false}>
                    <Table size="small" pagination={false} rowKey="user_name"
                      dataSource={alrt.unread_by_user}
                      columns={[
                        col('User', 'user_name', { render: v => <Text strong>{v}</Text> }),
                        col('Role', 'role', { render: v => <Tag>{v}</Tag> }),
                        col('Total', 'alerts_for_user', { align: 'right', render: v => fmt(v) }),
                        col('Unread', 'unread', { align: 'right', render: v => v > 0 ? <Tag color="red">{v}</Tag> : <Text type="secondary">0</Text> }),
                      ]}
                    />
                  </Card>
                </Col>
              </Row>

              <Card title="🔔 Recent Alerts (Last 50)" bordered={false}>
                <Table size="small" pagination={{ pageSize: 10 }} rowKey="id"
                  dataSource={alrt.recent_alerts}
                  columns={[
                    col('Type', 'type', { render: v => <Tag color="orange">{v?.replace('_', ' ')}</Tag> }),
                    col('Customer', 'company_name', { render: v => v || '—' }),
                    col('Message', 'message', { render: v => <Text ellipsis style={{ maxWidth: 280, fontSize: 12 }} title={v}>{v}</Text> }),
                    col('Status', 'is_read', { render: v => <Badge status={v ? 'success' : 'error'} text={v ? 'Read' : 'Unread'} /> }),
                    col('Date', 'created_at', { render: v => fmtDt(v) }),
                  ]}
                />
              </Card>
            </>
          )}
        </div>
      ),
    },

    /* ════════════ ACCOUNTING ════════════ */
    {
      key: 'accounting',
      label: <Space><BookOutlined />Accounting</Space>,
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Card bordered={false}>
            <RangeFilter value={range} onChange={v => v && setRange(v)} onApply={() => applyRange('/reports/accounting-summary', setAcct)} />
          </Card>
          {acct && (
            <>
              <Row gutter={[16, 16]}>
                <Col xs={12} sm={6}><StatCard title="Sales (ex-GST)" value={inr(acct.sales_summary?.total_subtotal, true)} color="#0d9488" icon={<BookOutlined />} /></Col>
                <Col xs={12} sm={6}><StatCard title="GST Collected" value={inr(acct.gst_summary?.total_gst, true)} color="#8b5cf6" icon={<DollarOutlined />} sub="CGST+SGST+IGST" /></Col>
                <Col xs={12} sm={6}><StatCard title="Total Invoiced" value={inr(acct.sales_summary?.total_with_gst, true)} color="#10b981" icon={<ArrowUpOutlined />} /></Col>
                <Col xs={12} sm={6}><StatCard title="Invoices Raised" value={fmt(acct.sales_summary?.total_invoices)} icon={<BarChartOutlined />} sub={`${acct.sales_summary?.paid} paid`} /></Col>
              </Row>

              {/* P&L */}
              <Row gutter={[16, 16]}>
                <Col xs={24} sm={8}>
                  <Card bordered={false} style={{ borderLeft: '4px solid #10b981' }}>
                    <Statistic title="Total Revenue" value={inr(acct.pl?.revenue)} valueStyle={{ color: '#10b981', fontSize: 22, fontWeight: 700 }} />
                  </Card>
                </Col>
                <Col xs={24} sm={8}>
                  <Card bordered={false} style={{ borderLeft: '4px solid #ef4444' }}>
                    <Statistic title="Total Expenses" value={inr(acct.pl?.expenses)} valueStyle={{ color: '#ef4444', fontSize: 22, fontWeight: 700 }} />
                  </Card>
                </Col>
                <Col xs={24} sm={8}>
                  <Card bordered={false} style={{ borderLeft: `4px solid ${acct.pl?.net_profit >= 0 ? '#0d9488' : '#ef4444'}` }}>
                    <Statistic title="Net Profit / Loss" value={inr(acct.pl?.net_profit)}
                      valueStyle={{ color: acct.pl?.net_profit >= 0 ? '#0d9488' : '#ef4444', fontSize: 22, fontWeight: 700 }} />
                  </Card>
                </Col>
              </Row>

              {/* GST breakdown */}
              <Card title="GST Breakdown" bordered={false}>
                <Row gutter={16}>
                  {[
                    { label: 'CGST (9%)', value: acct.gst_summary?.cgst, color: '#3b82f6', bg: '#eff6ff', sub: 'Intra-state' },
                    { label: 'SGST (9%)', value: acct.gst_summary?.sgst, color: '#10b981', bg: '#f0fdf4', sub: 'Intra-state' },
                    { label: 'IGST (18%)', value: acct.gst_summary?.igst, color: '#8b5cf6', bg: '#faf5ff', sub: 'Inter-state' },
                  ].map(({ label, value, color, bg, sub }) => (
                    <Col key={label} xs={24} sm={8}>
                      <div style={{ background: bg, borderRadius: 12, padding: '16px 20px', textAlign: 'center' }}>
                        <Text style={{ fontSize: 11, fontWeight: 600, color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</Text>
                        <div style={{ fontSize: 22, fontWeight: 700, color, margin: '4px 0' }}>{inr(value)}</div>
                        <Text type="secondary" style={{ fontSize: 11 }}>{sub}</Text>
                      </div>
                    </Col>
                  ))}
                </Row>
                <div style={{ textAlign: 'center', marginTop: 12, padding: '10px', background: '#f0fdfa', borderRadius: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Total GST Payable: </Text>
                  <Text style={{ fontSize: 18, fontWeight: 700, color: '#0d9488' }}>{inr(acct.gst_summary?.total_gst)}</Text>
                </div>
              </Card>

              <Row gutter={[16, 16]}>
                <Col xs={24} lg={14}>
                  <Card title="Monthly Sales Trend" bordered={false}>
                    <BarChart data={acct.monthly_sales} valueKey="total_with_gst" labelKey="month" formatValue={v => inr(v, true)} color="#0d9488" maxItems={12} />
                  </Card>
                </Col>
                <Col xs={24} lg={10}>
                  <Card title="Revenue by Service" bordered={false}>
                    <BarChart data={acct.service_breakdown} valueKey="revenue" labelKey="service_type" formatValue={v => inr(v, true)} color="#6366f1" />
                  </Card>
                </Col>
              </Row>

              <Row gutter={[16, 16]}>
                <Col xs={24} lg={10}>
                  <Card title="Invoice Status" bordered={false}>
                    {acct.invoice_status?.map(s => (
                      <div key={s.status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#fafafa', borderRadius: 8, marginBottom: 6 }}>
                        <Badge status={STATUS_COLOR[s.status] || 'default'} text={<Text style={{ textTransform: 'capitalize' }}>{s.status}</Text>} />
                        <Space>
                          <Text type="secondary" style={{ fontSize: 12 }}>{fmt(s.count)} invoices</Text>
                          <Text strong>{inr(s.amount, true)}</Text>
                        </Space>
                      </div>
                    ))}
                  </Card>
                </Col>
                <Col xs={24} lg={14}>
                  <Card title="🏆 Top Customers by Sales" bordered={false}>
                    <Table size="small" pagination={false} rowKey="customer_name"
                      dataSource={acct.top_customers}
                      columns={[
                        col('Customer', 'customer_name', { render: v => <Text strong style={{ fontSize: 12 }}>{v}</Text> }),
                        col('Invoices', 'invoice_count', { align: 'right', render: v => fmt(v) }),
                        col('Total (incl GST)', 'total_with_gst', { align: 'right', render: v => <Text strong style={{ color: '#0d9488' }}>{inr(v)}</Text> }),
                      ]}
                    />
                  </Card>
                </Col>
              </Row>
            </>
          )}
        </div>
      ),
    },
  ];

  /* ─── RENDER ──────────────────────────────────────────────── */
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <Title level={4} style={{ margin: 0 }}>Reports & Analytics</Title>
        <Space>
          <Button icon={<PrinterOutlined />} onClick={() => window.print()}>Print</Button>
          <Button icon={<ThunderboltOutlined />} loading={triggering} onClick={triggerMake}>
            Send to Make.com
          </Button>
        </Space>
      </div>

      {/* Tabs */}
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        type="card"
        size="middle"
        items={tabItems}
        tabBarStyle={{ marginBottom: 0 }}
      />

      {loading && (
        <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 1000, background: '#fff', padding: '8px 14px', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Spin size="small" />
          <Text style={{ fontSize: 12 }}>Loading...</Text>
        </div>
      )}
    </div>
  );
}
