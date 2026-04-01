import React, { useEffect, useState } from 'react';
import {
  Table, Button, Space, Typography, Tag, Select, Input,
  Badge, Row, Col, Statistic, Tooltip, Popconfirm,
  Card, Descriptions,
} from 'antd';
import {
  ShopOutlined, PlusOutlined, CheckCircleOutlined, StopOutlined,
  ReloadOutlined, EditOutlined, DeleteOutlined, SearchOutlined,
  PhoneOutlined, MailOutlined, GlobalOutlined,
} from '@ant-design/icons';
import api from '../../api';
import VendorFormModal from './VendorFormModal';

const { Text } = Typography;

const ALL_SERVICES = ['SMS', 'RCS', 'WABA', 'Voice', 'Chatbot', 'AI_Agent'];
const SVC_COLORS   = { SMS: 'cyan', RCS: 'geekblue', WABA: 'gold', Voice: 'blue', Chatbot: 'purple', AI_Agent: 'magenta' };

export default function Vendors() {
  const [vendors, setVendors]             = useState([]);
  const [loading, setLoading]             = useState(true);
  const [showModal, setShowModal]         = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [serviceFilter, setService]       = useState([]);
  const [statusFilter, setStatus]         = useState('all');
  const [search, setSearch]               = useState('');

  const load = () => {
    setLoading(true);
    api.get('/vendors').then(r => setVendors(r.data)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const toggleActive = async (id, is_active) => {
    await api.put(`/vendors/${id}`, { is_active: !is_active });
    load();
  };

  const deleteVendor = async (id) => {
    await api.delete(`/vendors/${id}`);
    load();
  };

  const openEdit = (vendor) => { setEditingVendor(vendor); setShowModal(true); };
  const openAdd  = () => { setEditingVendor(null); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditingVendor(null); load(); };

  // Derived
  const activeCount = vendors.filter(v => v.is_active).length;

  const filtered = vendors.filter(v => {
    if (statusFilter === 'active'   && !v.is_active) return false;
    if (statusFilter === 'inactive' &&  v.is_active) return false;
    if (serviceFilter.length && !serviceFilter.some(s => (v.services || []).includes(s))) return false;
    if (search) {
      const q = search.toLowerCase();
      return (v.name || '').toLowerCase().includes(q)
          || (v.company_name || '').toLowerCase().includes(q)
          || (v.contact_person || '').toLowerCase().includes(q)
          || (v.email || '').toLowerCase().includes(q)
          || (v.city || '').toLowerCase().includes(q);
    }
    return true;
  });

  const columns = [
    {
      title: 'Vendor',
      key: 'vendor',
      width: 220,
      render: (_, v) => (
        <div>
          <div style={{ fontWeight: 700, fontSize: 13, color: '#111827' }}>{v.name}</div>
          {v.company_name && (
            <div style={{ fontSize: 11, color: '#6b7280', marginTop: 1 }}>{v.company_name}</div>
          )}
        </div>
      ),
    },
    {
      title: 'Contact',
      key: 'contact',
      width: 200,
      render: (_, v) => (
        <div style={{ fontSize: 12 }}>
          {v.contact_person && (
            <div style={{ fontWeight: 600, color: '#374151', marginBottom: 2 }}>{v.contact_person}</div>
          )}
          {v.phone && (
            <div style={{ color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}>
              <PhoneOutlined style={{ fontSize: 10 }} /> {v.phone}
            </div>
          )}
          {v.email && (
            <div style={{ color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}>
              <MailOutlined style={{ fontSize: 10 }} />
              <a href={`mailto:${v.email}`} style={{ color: '#0d9488' }}>{v.email}</a>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Location',
      key: 'location',
      width: 160,
      render: (_, v) => (
        <div style={{ fontSize: 12, color: '#374151' }}>
          {v.city && v.state ? `${v.city}, ${v.state}` : v.city || v.state || <Text type="secondary">—</Text>}
          {v.website && (
            <div style={{ marginTop: 2 }}>
              <a href={v.website.startsWith('http') ? v.website : `https://${v.website}`} target="_blank" rel="noreferrer"
                style={{ color: '#0d9488', fontSize: 11, display: 'flex', alignItems: 'center', gap: 3 }}>
                <GlobalOutlined style={{ fontSize: 10 }} /> {v.website.replace(/^https?:\/\//, '')}
              </a>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'GSTIN',
      dataIndex: 'gstin',
      key: 'gstin',
      width: 160,
      render: (g) => g
        ? <Text code style={{ fontSize: 11 }}>{g}</Text>
        : <Text type="secondary" style={{ fontSize: 11 }}>—</Text>,
    },
    {
      title: 'Services',
      dataIndex: 'services',
      key: 'services',
      width: 200,
      render: (services) => (
        <Space size={3} wrap>
          {(services || []).length > 0
            ? services.map(s => <Tag key={s} color={SVC_COLORS[s] || 'default'} style={{ fontSize: 10, margin: 0 }}>{s}</Tag>)
            : <Text type="secondary" style={{ fontSize: 11 }}>None</Text>
          }
        </Space>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      width: 90,
      render: (_, v) => (
        <Badge
          status={v.is_active ? 'success' : 'error'}
          text={<Text style={{ fontSize: 12 }}>{v.is_active ? 'Active' : 'Inactive'}</Text>}
        />
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 130,
      fixed: 'right',
      render: (_, v) => (
        <Space>
          <Tooltip title="Edit">
            <Button size="small" type="text" icon={<EditOutlined />} style={{ color: '#0d9488' }} onClick={() => openEdit(v)} />
          </Tooltip>
          <Tooltip title={v.is_active ? 'Deactivate' : 'Activate'}>
            <Button
              size="small" type="text"
              icon={v.is_active ? <StopOutlined /> : <CheckCircleOutlined />}
              style={{ color: v.is_active ? '#ef4444' : '#10b981' }}
              onClick={() => toggleActive(v.id, v.is_active)}
            />
          </Tooltip>
          <Popconfirm title="Delete this vendor?" onConfirm={() => deleteVendor(v.id)} okText="Yes" cancelText="No">
            <Tooltip title="Delete">
              <Button size="small" type="text" icon={<DeleteOutlined />} style={{ color: '#ef4444' }} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Summary stats */}
      <Row gutter={[12, 12]}>
        <Col xs={8}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
            <Statistic title="Total Vendors" value={vendors.length} prefix={<ShopOutlined />} valueStyle={{ color: '#0d9488' }} />
          </Card>
        </Col>
        <Col xs={8}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
            <Statistic title="Active" value={activeCount} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#10b981' }} />
          </Card>
        </Col>
        <Col xs={8}>
          <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
            <Statistic title="Inactive" value={vendors.length - activeCount} prefix={<StopOutlined />} valueStyle={{ color: '#ef4444' }} />
          </Card>
        </Col>
      </Row>

      {/* Main table card */}
      <Card
        bordered={false}
        style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}
        bodyStyle={{ padding: 0 }}
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShopOutlined />
            <span>Vendors</span>
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 400 }}>({filtered.length} of {vendors.length})</Text>
          </div>
        }
        extra={
          <Space wrap>
            <Input
              prefix={<SearchOutlined style={{ color: '#9ca3af' }} />}
              placeholder="Search vendor, company, email…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              allowClear
              style={{ width: 220 }}
            />
            <Select
              value={statusFilter}
              onChange={setStatus}
              style={{ width: 110 }}
              options={[
                { value: 'all',      label: 'All Status' },
                { value: 'active',   label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
            <Select
              mode="multiple"
              placeholder="Services"
              value={serviceFilter}
              onChange={setService}
              style={{ minWidth: 160 }}
              maxTagCount={2}
              allowClear
              options={ALL_SERVICES.map(s => ({
                value: s,
                label: <Tag color={SVC_COLORS[s]} style={{ marginRight: 0 }}>{s}</Tag>,
              }))}
            />
            <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={openAdd}
              style={{ background: '#0d9488', borderColor: '#0d9488' }}
            >
              Add Vendor
            </Button>
          </Space>
        }
      >
        <Table
          dataSource={filtered}
          columns={columns}
          rowKey="id"
          loading={loading}
          size="middle"
          scroll={{ x: 1100 }}
          pagination={{ pageSize: 15, showSizeChanger: true, showTotal: (t) => `${t} vendors` }}
          expandable={{
            expandedRowRender: (v) => (
              <div style={{ padding: '8px 16px' }}>
                <Descriptions size="small" column={3} bordered={false}
                  items={[
                    { key: 'addr',  label: 'Address',  children: v.address || '—' },
                    { key: 'notes', label: 'Notes',    children: v.notes   || '—' },
                    { key: 'since', label: 'Added',    children: v.created_at ? new Date(v.created_at).toLocaleDateString('en-IN') : '—' },
                  ]}
                />
              </div>
            ),
            rowExpandable: (v) => !!(v.address || v.notes),
          }}
          rowClassName={(v) => !v.is_active ? 'ant-table-row-inactive' : ''}
        />
      </Card>

      <VendorFormModal
        open={showModal}
        editingVendor={editingVendor}
        onClose={closeModal}
      />
    </div>
  );
}
