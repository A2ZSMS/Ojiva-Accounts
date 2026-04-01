import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card, Tabs, Table, Tag, Button, Space, Typography, Statistic, Row, Col, Badge,
  Descriptions, Empty, Avatar, Spin,
} from 'antd';
import {
  ArrowLeftOutlined, PlusOutlined, WalletOutlined, WarningOutlined,
  CheckCircleOutlined, ClockCircleOutlined, FileTextOutlined,
  SwapOutlined, DollarCircleOutlined, EditOutlined, TeamOutlined,
  ArrowUpOutlined, ArrowDownOutlined, PhoneOutlined, MailOutlined,
  UserOutlined, HistoryOutlined, GlobalOutlined, BankOutlined,
} from '@ant-design/icons';
import api from '../../api';
import { useAuth } from '../../contexts/AuthContext';
import {
  BILLING_COLOR, TXN_COLOR, INV_STATUS, getInitials,
} from '../../shared/constants';
import AddPaymentModal from './AddPaymentModal';
import EditDetailModal from './EditDetailModal';
import EditServicesModal from './EditServicesModal';
import RecordInvoicePaymentModal from './RecordInvoicePaymentModal';
import ActivityTab from './ActivityTab';

const { Text, Title } = Typography;

const STATUS_META  = {
  active:     { color: 'success',  bg: '#f0fdf4', border: '#86efac', text: '#15803d' },
  onboarding: { color: 'warning',  bg: '#fffbeb', border: '#fcd34d', text: '#d97706' },
  inactive:   { color: 'default',  bg: '#f9fafb', border: '#e5e7eb', text: '#6b7280' },
  suspended:  { color: 'error',    bg: '#fef2f2', border: '#fca5a5', text: '#dc2626' },
};

const lastRecharge = txns => {
  const t = txns.find(t => t.type === 'top_up');
  return t ? new Date(t.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
};
const totalPaid = txns =>
  txns.filter(t => ['top_up','invoice_payment','partial_payment'].includes(t.type))
      .reduce((s, t) => s + parseFloat(t.amount), 0);

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const [customer, setCustomer]         = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [invoices, setInvoices]         = useState([]);
  const [onboarding, setOnboarding]     = useState([]);
  const [loading, setLoading]           = useState(true);
  const [showPayment, setShowPayment]   = useState(false);
  const [showEditCustomer, setShowEditCustomer]   = useState(false);
  const [showEditServices, setShowEditServices]   = useState(false);
  const [showRecordPayment, setShowRecordPayment] = useState(false);
  const [selectedInvoice, setSelectedInvoice]     = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [c, t, inv, ob] = await Promise.all([
        api.get(`/customers/${id}`),
        can('admin','accounts_staff') ? api.get(`/financial/transactions/${id}`) : Promise.resolve({ data: [] }),
        can('admin','accounts_staff') ? api.get(`/financial/invoices/${id}`)     : Promise.resolve({ data: [] }),
        api.get(`/onboarding/customer/${id}`),
      ]);
      setCustomer(c.data); setTransactions(t.data); setInvoices(inv.data); setOnboarding(ob.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '80px 0' }}>
      <Spin size="large" />
    </div>
  );
  if (!customer) return (
    <Card style={{ textAlign: 'center', padding: 40 }}>
      <Text type="secondary">Customer not found.</Text>
    </Card>
  );

  const lowBalance = parseFloat(customer.current_balance) < parseFloat(customer.balance_threshold);
  const statusMeta = STATUS_META[customer.status] || STATUS_META.inactive;

  /* -- Transaction columns -- */
  const txnColumns = [
    {
      title: 'Date', dataIndex: 'created_at', key: 'date', width: 110,
      render: v => (
        <div>
          <Text style={{ fontSize: 13, fontWeight: 500 }}>{new Date(v).toLocaleDateString('en-IN', { day:'numeric', month:'short' })}</Text>
          <br /><Text type="secondary" style={{ fontSize: 11 }}>{new Date(v).getFullYear()}</Text>
        </div>
      ),
      sorter: (a,b) => new Date(a.created_at) - new Date(b.created_at),
      defaultSortOrder: 'descend',
    },
    {
      title: 'Type', dataIndex: 'type', key: 'type',
      render: v => <Tag color={TXN_COLOR[v]||'default'}>{v.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}</Tag>,
    },
    {
      title: 'Amount', dataIndex: 'amount', key: 'amount',
      render: (v,r) => {
        const debit = ['deduction','adjustment'].includes(r.type);
        return (
          <Text strong style={{ color: debit ? '#ef4444' : '#10b981', fontSize: 14 }}>
            {debit ? <ArrowDownOutlined /> : <ArrowUpOutlined />} ₹{Number(v).toLocaleString('en-IN')}
          </Text>
        );
      },
      sorter: (a,b) => parseFloat(a.amount) - parseFloat(b.amount),
    },
    {
      title: 'Mode', dataIndex: 'payment_mode', key: 'mode',
      render: v => v ? <Tag>{v.replace(/_/g,' ').toUpperCase()}</Tag> : <Text type="secondary">—</Text>,
    },
    {
      title: 'Reference', dataIndex: 'reference_number', key: 'ref',
      render: v => v ? <Text style={{ fontSize: 11, fontFamily: 'monospace', color: '#6b7280' }}>{v}</Text> : <Text type="secondary">—</Text>,
    },
    {
      title: 'By', dataIndex: 'created_by_name', key: 'by',
      render: v => <Text type="secondary" style={{ fontSize: 12 }}>{v||'—'}</Text>,
    },
  ];

  /* -- Invoice columns -- */
  const invColumns = [
    {
      title: 'Invoice #', dataIndex: 'invoice_number', key: 'num',
      render: v => <Text style={{ fontFamily:'monospace', color:'#0d9488', fontSize:12, fontWeight:600 }}>{v}</Text>,
    },
    {
      title: 'Amount', dataIndex: 'amount', key: 'amount',
      render: v => <Text strong>₹{Number(v).toLocaleString('en-IN')}</Text>,
      sorter: (a,b) => a.amount - b.amount,
    },
    {
      title: 'Paid', dataIndex: 'paid_amount', key: 'paid',
      render: v => <Text style={{ color:'#10b981', fontWeight:600 }}>₹{Number(v).toLocaleString('en-IN')}</Text>,
    },
    {
      title: 'Pending', key: 'pending',
      render: (_,r) => <Text style={{ color:'#ef4444', fontWeight:600 }}>₹{Number(r.amount-r.paid_amount).toLocaleString('en-IN')}</Text>,
    },
    {
      title: 'Due Date', dataIndex: 'due_date', key: 'due',
      render: v => v ? new Date(v).toLocaleDateString('en-IN') : '—',
    },
    {
      title: 'Status', dataIndex: 'status', key: 'status',
      render: v => {
        const m = INV_STATUS[v] || { color:'default', text: v };
        return <Tag color={m.color}>{m.text}</Tag>;
      },
    },
    ...(can('admin','accounts_staff') ? [{
      title: 'Action', key: 'action', width: 150,
      render: (_,record) => {
        if (record.status === 'paid') return <Text type="secondary" style={{ fontSize:12 }}>Fully paid</Text>;
        return (
          <Button
            size="small"
            icon={<DollarCircleOutlined />}
            onClick={() => { setSelectedInvoice(record); setShowRecordPayment(true); }}
            style={{ color:'#0d9488', borderColor:'#0d9488', fontSize:12 }}
          >
            Record Payment
          </Button>
        );
      },
    }] : []),
  ];

  /* -- Tabs -- */
  const tabItems = [
    {
      key: 'overview',
      label: <Space size={6}><TeamOutlined />Overview</Space>,
      children: (
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Card
              bordered={false}
              title={<Space><UserOutlined style={{ color:'#0d9488' }} /><Text strong style={{ fontSize:13 }}>Contact Details</Text></Space>}
            >
              <Descriptions column={1} size="small"
                labelStyle={{ color:'#9ca3af', fontSize:12, width:130, fontWeight:500 }}
                contentStyle={{ fontSize:13, color:'#111827' }}
              >
                <Descriptions.Item label="Contact Person">{customer.contact_person||'—'}</Descriptions.Item>
                <Descriptions.Item label="Email">
                  {customer.email ? (
                    <Space size={4}><MailOutlined style={{ color:'#9ca3af', fontSize:11 }} />{customer.email}</Space>
                  ) : '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Mobile">
                  {customer.mobile ? (
                    <Space size={4}><PhoneOutlined style={{ color:'#9ca3af', fontSize:11 }} />{customer.mobile}</Space>
                  ) : '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Sales Rep">{customer.sales_rep_name||'—'}</Descriptions.Item>
                <Descriptions.Item label="Member Since">
                  {new Date(customer.created_at).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}
                </Descriptions.Item>
              </Descriptions>

              {(customer.gstin || customer.industry || customer.address || customer.city || customer.website) && (
                <Descriptions
                  title={<Text style={{ fontSize:12, color:'#6b7280', fontWeight:600, textTransform:'uppercase' }}>Business Details</Text>}
                  size="small"
                  column={2}
                  style={{ marginTop: 16 }}
                >
                  {customer.gstin && (
                    <Descriptions.Item label="GSTIN" span={2}>
                      <Text style={{ fontFamily:'monospace', fontSize:12 }}>{customer.gstin}</Text>
                    </Descriptions.Item>
                  )}
                  {customer.industry && (
                    <Descriptions.Item label="Industry">{customer.industry}</Descriptions.Item>
                  )}
                  {customer.website && (
                    <Descriptions.Item label="Website">
                      <a href={customer.website} target="_blank" rel="noreferrer" style={{ color:'#0d9488' }}>{customer.website}</a>
                    </Descriptions.Item>
                  )}
                  {(customer.address || customer.city || customer.state) && (
                    <Descriptions.Item label="Address" span={2}>
                      {[customer.address, customer.city, customer.state].filter(Boolean).join(', ')}
                    </Descriptions.Item>
                  )}
                </Descriptions>
              )}
            </Card>
          </Col>
          <Col xs={24} md={12}>
            <Card
              bordered={false}
              title={<Space><SwapOutlined style={{ color:'#0d9488' }} /><Text strong style={{ fontSize:13 }}>Active Services</Text></Space>}
              extra={can('admin','accounts_staff') && (
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => setShowEditServices(true)}
                  style={{ color:'#0d9488', borderColor:'#0d9488', fontSize:12 }}
                >
                  Edit Services
                </Button>
              )}
            >
              {customer.services?.length > 0 ? (
                <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                  {customer.services.map(s => (
                    <div key={s.service_type} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'6px 0', borderBottom:'1px solid #f9fafb' }}>
                      <Text style={{ fontSize:13, fontWeight:500 }}>{s.service_type}</Text>
                      {s.status === 'active'
                        ? <Badge status="success" text={<Text style={{ fontSize:12, color:'#10b981' }}>Active</Text>} />
                        : <Badge status="warning" text={<Text style={{ fontSize:12, color:'#d97706' }}>{s.status}</Text>} />
                      }
                    </div>
                  ))}
                </div>
              ) : <Text type="secondary" style={{ fontSize:12 }}>No services assigned</Text>}
            </Card>
          </Col>
          {customer.notes && (
            <Col xs={24}>
              <Card bordered={false} title={<Text strong style={{ fontSize:13 }}>Notes</Text>}>
                <Text style={{ fontSize:13, color:'#4b5563', lineHeight:1.7 }}>{customer.notes}</Text>
              </Card>
            </Col>
          )}
        </Row>
      ),
    },
    {
      key: 'transactions',
      label: <Space size={6}><DollarCircleOutlined />Transactions <Tag style={{ fontSize:11 }}>{transactions.length}</Tag></Space>,
      children: (
        <Card bordered={false} bodyStyle={{ padding:0 }}>
          <Table
            columns={txnColumns}
            dataSource={transactions}
            rowKey="id"
            size="middle"
            pagination={{ pageSize:15, showTotal:(t,r)=>`${r[0]}–${r[1]} of ${t}` }}
            locale={{ emptyText:<Empty description="No transactions yet" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ padding:40 }} /> }}
            scroll={{ x:750 }}
          />
        </Card>
      ),
    },
    {
      key: 'invoices',
      label: <Space size={6}><FileTextOutlined />Invoices <Tag style={{ fontSize:11 }}>{invoices.length}</Tag></Space>,
      children: (
        <Card bordered={false} bodyStyle={{ padding:0 }}>
          <Table
            columns={invColumns}
            dataSource={invoices}
            rowKey="id"
            size="middle"
            pagination={{ pageSize:15 }}
            locale={{ emptyText:<Empty description="No invoices yet" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ padding:40 }} /> }}
            scroll={{ x:850 }}
          />
        </Card>
      ),
    },
    {
      key: 'onboarding',
      label: <Space size={6}><SwapOutlined />Onboarding <Tag style={{ fontSize:11 }}>{onboarding.length}</Tag></Space>,
      children: onboarding.length === 0
        ? <Empty description="No onboarding records" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ padding:40 }} />
        : (
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {onboarding.map(ob => (
              <Card key={ob.id} bordered={false}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
                  <Space>
                    <Text strong style={{ fontSize:14 }}>{ob.service_type}</Text>
                    <Tag color="blue" style={{ fontSize:11 }}>{ob.stage.replace(/_/g,' ')}</Tag>
                  </Space>
                  <Tag color={ob.days_in_stage > 7 ? 'red' : 'green'}>{ob.days_in_stage}d in stage</Tag>
                </div>
                {ob.checklist?.length > 0 && (
                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                    {ob.checklist.map(item => (
                      <div key={item.id} style={{ display:'flex', alignItems:'center', gap:10 }}>
                        {item.is_completed
                          ? <CheckCircleOutlined style={{ color:'#10b981', fontSize:14 }} />
                          : <ClockCircleOutlined style={{ color:'#d1d5db', fontSize:14 }} />
                        }
                        <Text style={{
                          fontSize:13,
                          color: item.is_completed ? '#9ca3af' : '#374151',
                          textDecoration: item.is_completed ? 'line-through' : 'none',
                        }}>
                          {item.item_name}
                        </Text>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
        ),
    },
    {
      key: 'activity',
      label: <Space size={6}><HistoryOutlined />Activity</Space>,
      children: <ActivityTab customerId={id} />,
    },
  ];

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

      {/* -- Breadcrumb / Back -- */}
      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(-1)}
          style={{ color:'#6b7280', fontSize:13, paddingLeft:0 }}
        >
          Back
        </Button>
        <Text type="secondary" style={{ fontSize:12 }}>/</Text>
        <Text type="secondary" style={{ fontSize:12 }}>Customers</Text>
        <Text type="secondary" style={{ fontSize:12 }}>/</Text>
        <Text style={{ fontSize:12, color:'#374151' }}>{customer.company_name}</Text>
      </div>

      {/* -- Customer Header Card -- */}
      <Card
        bordered={false}
        bodyStyle={{ padding:'20px 24px' }}
        style={{ borderLeft: `4px solid ${statusMeta.text}` }}
      >
        <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:12 }}>
          <Space size={16} align="start">
            <Avatar
              size={56}
              style={{ background: 'linear-gradient(135deg, #0d9488, #0f766e)', fontSize:20, fontWeight:700, flexShrink:0 }}
            >
              {getInitials(customer.company_name)}
            </Avatar>
            <div>
              <Title level={4} style={{ margin:0, color:'#111827' }}>{customer.company_name}</Title>
              <Space size={8} style={{ marginTop:6 }}>
                <Text style={{ fontFamily:'monospace', color:'#0d9488', fontSize:12, background:'#f0fdfa', padding:'2px 8px', borderRadius:4 }}>
                  {customer.customer_id}
                </Text>
                <Tag color={BILLING_COLOR[customer.billing_type]||'default'} style={{ fontSize:11 }}>
                  {customer.billing_type}
                </Tag>
                <span style={{
                  display:'inline-flex', alignItems:'center', gap:4,
                  padding:'2px 10px', borderRadius:20, fontSize:11, fontWeight:600,
                  background: statusMeta.bg, color: statusMeta.text, border:`1px solid ${statusMeta.border}`,
                }}>
                  <span style={{ width:6, height:6, borderRadius:'50%', background:statusMeta.text, display:'inline-block' }} />
                  {customer.status.charAt(0).toUpperCase() + customer.status.slice(1)}
                </span>
              </Space>
            </div>
          </Space>

          {can('admin','accounts_staff') && (
            <Space>
              <Button
                icon={<EditOutlined />}
                onClick={() => setShowEditCustomer(true)}
                style={{ borderColor:'#e5e7eb', color:'#374151' }}
              >
                Edit
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setShowPayment(true)}
                style={{ background:'#0d9488', borderColor:'#0d9488', fontWeight:600 }}
              >
                Add Payment
              </Button>
            </Space>
          )}
        </div>
      </Card>

      {/* -- Balance Stats -- */}
      {can('admin','accounts_staff') && (
        <Row gutter={[12, 12]}>
          <Col xs={12} sm={6}>
            <Card bordered={false} bodyStyle={{ padding:'14px 18px' }}
              style={{ borderTop: `3px solid ${lowBalance ? '#ef4444' : '#0d9488'}` }}>
              <Statistic
                title="Current Balance"
                value={Number(customer.current_balance||0)}
                formatter={v=>`₹${Number(v).toLocaleString('en-IN')}`}
                valueStyle={{ color: lowBalance ? '#ef4444' : '#0d9488', fontSize:20, fontWeight:700 }}
                prefix={lowBalance ? <WarningOutlined /> : <WalletOutlined />}
              />
              {lowBalance && <Text style={{ fontSize:10, color:'#ef4444', fontWeight:600 }}>⚠ Below Threshold</Text>}
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card bordered={false} bodyStyle={{ padding:'14px 18px' }}>
              <Statistic
                title="Alert Threshold"
                value={Number(customer.balance_threshold||0)}
                formatter={v=>`₹${Number(v).toLocaleString('en-IN')}`}
                valueStyle={{ fontSize:20, fontWeight:700, color:'#374151' }}
              />
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card bordered={false} bodyStyle={{ padding:'14px 18px' }}>
              <div>
                <Text style={{ fontSize:11, fontWeight:700, color:'#6b7280', textTransform:'uppercase', letterSpacing:'0.06em' }}>Last Recharge</Text>
                <div style={{ fontSize:18, fontWeight:700, color:'#374151', marginTop:6 }}>{lastRecharge(transactions)}</div>
              </div>
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card bordered={false} bodyStyle={{ padding:'14px 18px' }}
              style={{ borderTop:'3px solid #10b981' }}>
              <Statistic
                title="Total Paid (Lifetime)"
                value={totalPaid(transactions)}
                formatter={v=>`₹${Number(v).toLocaleString('en-IN')}`}
                valueStyle={{ fontSize:20, fontWeight:700, color:'#10b981' }}
              />
            </Card>
          </Col>
        </Row>
      )}

      {/* -- Tabs -- */}
      <Card
        bordered={false}
        bodyStyle={{ padding:'0 20px 20px' }}
      >
        <Tabs
          items={tabItems}
          type="line"
          tabBarStyle={{ marginBottom:16, paddingTop:4 }}
        />
      </Card>

      {/* -- Modals -- */}
      <AddPaymentModal
        customerId={id}
        open={showPayment}
        onClose={() => { setShowPayment(false); load(); }}
      />
      <EditDetailModal
        customer={customer}
        open={showEditCustomer}
        onClose={() => { setShowEditCustomer(false); load(); }}
      />
      <EditServicesModal
        customer={customer}
        open={showEditServices}
        onClose={() => { setShowEditServices(false); load(); }}
      />
      <RecordInvoicePaymentModal
        invoice={selectedInvoice}
        open={showRecordPayment}
        onClose={() => { setShowRecordPayment(false); setSelectedInvoice(null); load(); }}
      />
    </div>
  );
}
