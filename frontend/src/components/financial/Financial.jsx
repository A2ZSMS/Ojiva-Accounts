import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card, Table, Statistic, Row, Col, Tag, Typography, Space, Button,
  Input, Select, DatePicker, Badge, Empty, Avatar,
} from 'antd';
import {
  WalletOutlined, WarningOutlined, FileTextOutlined, ClockCircleOutlined,
  ReloadOutlined, ArrowUpOutlined, ArrowDownOutlined, DollarCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../api';
import { TXN_COLOR, TXN_LABEL } from '../../shared/constants';

const { Text } = Typography;
const { RangePicker } = DatePicker;

export default function Financial() {
  const navigate = useNavigate();
  const [summary, setSummary]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [typeFilter, setType]     = useState([]);
  const [dateRange, setDateRange] = useState(null);

  const load = () => {
    setLoading(true);
    api.get('/financial/summary').then(r => setSummary(r.data)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const { balances, invoices, recent_payments } = summary || {};

  const filtered = (recent_payments || []).filter(t => {
    if (search && !t.company_name?.toLowerCase().includes(search.toLowerCase())) return false;
    if (typeFilter.length && !typeFilter.includes(t.type)) return false;
    if (dateRange?.[0] && dayjs(t.created_at).isBefore(dateRange[0], 'day')) return false;
    if (dateRange?.[1] && dayjs(t.created_at).isAfter(dateRange[1], 'day')) return false;
    return true;
  });

  const totalIn  = filtered.filter(t => !['deduction','adjustment'].includes(t.type)).reduce((s,t) => s + parseFloat(t.amount||0), 0);
  const totalOut = filtered.filter(t =>  ['deduction','adjustment'].includes(t.type)).reduce((s,t) => s + parseFloat(t.amount||0), 0);

  const columns = [
    {
      title: 'Date',
      dataIndex: 'created_at',
      key: 'date',
      width: 105,
      render: v => (
        <div>
          <Text style={{ fontSize:13, fontWeight:600, color:'#111827' }}>
            {new Date(v).toLocaleDateString('en-IN', { day:'numeric', month:'short' })}
          </Text>
          <br />
          <Text type="secondary" style={{ fontSize:11 }}>{new Date(v).getFullYear()}</Text>
        </div>
      ),
      sorter: (a,b) => new Date(a.created_at) - new Date(b.created_at),
      defaultSortOrder: 'descend',
    },
    {
      title: 'Customer',
      key: 'customer',
      render: (_, r) => (
        <Space>
          <Avatar size={30} style={{ background:'#f0fdfa', color:'#0d9488', fontSize:12, fontWeight:700, flexShrink:0 }}>
            {r.company_name?.charAt(0)?.toUpperCase() || '?'}
          </Avatar>
          <div>
            <Text
              style={{ color:'#0d9488', fontWeight:600, fontSize:13, cursor:'pointer' }}
              onClick={() => navigate(`/customers/${r.customer_id}`)}
            >
              {r.company_name}
            </Text>
            <br />
            <Text type="secondary" style={{ fontSize:11, fontFamily:'monospace' }}>{r.cust_id}</Text>
          </div>
        </Space>
      ),
      sorter: (a,b) => (a.company_name||'').localeCompare(b.company_name||''),
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      width: 160,
      render: v => <Tag color={TXN_COLOR[v]||'default'}>{TXN_LABEL[v]||v}</Tag>,
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      width: 140,
      align: 'right',
      render: (v,r) => {
        const isDebit = ['deduction','adjustment'].includes(r.type);
        return (
          <Text strong style={{ color: isDebit ? '#ef4444' : '#10b981', fontSize:14 }}>
            {isDebit ? <ArrowDownOutlined /> : <ArrowUpOutlined />}{' '}
            ₹{Number(v).toLocaleString('en-IN')}
          </Text>
        );
      },
      sorter: (a,b) => parseFloat(a.amount) - parseFloat(b.amount),
    },
    {
      title: 'Mode',
      dataIndex: 'payment_mode',
      key: 'mode',
      width: 130,
      render: v => v
        ? <Tag>{v.replace(/_/g,' ').toUpperCase()}</Tag>
        : <Text type="secondary">—</Text>,
    },
    {
      title: 'Reference',
      dataIndex: 'reference_number',
      key: 'ref',
      render: v => v
        ? <Text style={{ fontSize:11, fontFamily:'monospace', color:'#6b7280' }}>{v}</Text>
        : <Text type="secondary">—</Text>,
    },
  ];

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

      {/* -- Summary Cards -- */}
      <Row gutter={[12, 12]}>
        {[
          {
            title: 'Total Wallet Balance',
            value: Number(balances?.total_wallet_balance || 0),
            prefix: <WalletOutlined />,
            color: '#0d9488',
            formatter: v => `₹${Number(v).toLocaleString('en-IN')}`,
            borderColor: '#0d9488',
          },
          {
            title: 'Low Balance Accounts',
            value: balances?.low_balance_count || 0,
            prefix: <WarningOutlined />,
            color: '#ef4444',
            suffix: 'accounts',
            borderColor: '#ef4444',
          },
          {
            title: 'Total Pending Dues',
            value: Number(invoices?.total_pending || 0),
            prefix: <FileTextOutlined />,
            color: '#f59e0b',
            formatter: v => `₹${Number(v).toLocaleString('en-IN')}`,
            borderColor: '#f59e0b',
          },
          {
            title: 'Overdue Invoices',
            value: invoices?.overdue_count || 0,
            prefix: <ClockCircleOutlined />,
            color: '#ef4444',
            suffix: 'invoices',
            borderColor: '#dc2626',
          },
        ].map(card => (
          <Col xs={12} sm={6} key={card.title}>
            <Card
              bordered={false}
              loading={loading}
              bodyStyle={{ padding:'14px 18px' }}
              style={{ borderTop:`3px solid ${card.borderColor}` }}
            >
              <Statistic
                title={card.title}
                value={card.value}
                prefix={React.cloneElement(card.prefix, { style:{ color:card.color } })}
                formatter={card.formatter}
                suffix={card.suffix ? <Text type="secondary" style={{ fontSize:11 }}>{card.suffix}</Text> : undefined}
                valueStyle={{ color:card.color, fontSize:20, fontWeight:700 }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      {/* -- Flow Summary Strip -- */}
      {!loading && filtered.length > 0 && (
        <Row gutter={[12, 12]}>
          <Col xs={24} sm={8}>
            <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:8, padding:'10px 14px', display:'flex', alignItems:'center', gap:10 }}>
              <ArrowUpOutlined style={{ color:'#10b981', fontSize:16 }} />
              <div>
                <Text style={{ fontSize:11, color:'#6b7280', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.05em' }}>Total In</Text>
                <div style={{ fontSize:16, fontWeight:700, color:'#10b981' }}>₹{totalIn.toLocaleString('en-IN')}</div>
              </div>
            </div>
          </Col>
          <Col xs={24} sm={8}>
            <div style={{ background:'#fef2f2', border:'1px solid #fecaca', borderRadius:8, padding:'10px 14px', display:'flex', alignItems:'center', gap:10 }}>
              <ArrowDownOutlined style={{ color:'#ef4444', fontSize:16 }} />
              <div>
                <Text style={{ fontSize:11, color:'#6b7280', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.05em' }}>Total Out</Text>
                <div style={{ fontSize:16, fontWeight:700, color:'#ef4444' }}>₹{totalOut.toLocaleString('en-IN')}</div>
              </div>
            </div>
          </Col>
          <Col xs={24} sm={8}>
            <div style={{ background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:8, padding:'10px 14px', display:'flex', alignItems:'center', gap:10 }}>
              <DollarCircleOutlined style={{ color:'#3b82f6', fontSize:16 }} />
              <div>
                <Text style={{ fontSize:11, color:'#6b7280', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.05em' }}>Net (filtered)</Text>
                <div style={{ fontSize:16, fontWeight:700, color:'#3b82f6' }}>₹{(totalIn - totalOut).toLocaleString('en-IN')}</div>
              </div>
            </div>
          </Col>
        </Row>
      )}

      {/* -- Transactions Table -- */}
      <Card
        bordered={false}
        bodyStyle={{ padding:0 }}
        title={
          <Space>
            <DollarCircleOutlined style={{ color:'#0d9488' }} />
            <Text strong style={{ fontSize:14 }}>Recent Transactions</Text>
            <Badge count={filtered.length} showZero
              style={{ backgroundColor:'#0d9488', boxShadow:'none' }} />
          </Space>
        }
        extra={
          <Space wrap size={8}>
            <Input.Search
              placeholder="Search customer…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              allowClear
              style={{ width:190 }}
              size="small"
            />
            <Select
              mode="multiple"
              placeholder="Filter by type"
              value={typeFilter}
              onChange={setType}
              style={{ minWidth:170 }}
              maxTagCount={1}
              size="small"
              allowClear
              options={Object.entries(TXN_LABEL).map(([value, label]) => ({
                value,
                label: <Tag color={TXN_COLOR[value]} style={{ marginRight:0, fontSize:11 }}>{label}</Tag>,
              }))}
            />
            <RangePicker
              value={dateRange}
              onChange={setDateRange}
              format="DD MMM"
              allowClear
              size="small"
              style={{ borderRadius:6 }}
              presets={[
                { label:'Today',       value:[dayjs(), dayjs()] },
                { label:'Last 7 days', value:[dayjs().subtract(7,'d'), dayjs()] },
                { label:'Last 30 days',value:[dayjs().subtract(30,'d'), dayjs()] },
                { label:'This month',  value:[dayjs().startOf('month'), dayjs()] },
              ]}
            />
            <Button icon={<ReloadOutlined />} onClick={load} size="small">Refresh</Button>
          </Space>
        }
      >
        <Table
          columns={columns}
          dataSource={filtered}
          rowKey="id"
          loading={loading}
          size="middle"
          pagination={{
            pageSize:20,
            showSizeChanger:true,
            pageSizeOptions:['10','20','50'],
            showTotal:(t,r) => `${r[0]}–${r[1]} of ${t} transactions`,
          }}
          locale={{ emptyText:<Empty description="No transactions found" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ padding:40 }} /> }}
          scroll={{ x:900 }}
        />
      </Card>

    </div>
  );
}
