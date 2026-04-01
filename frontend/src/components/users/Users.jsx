import React, { useEffect, useState } from 'react';
import {
  Card, Table, Button, Space, Typography, Badge, Tag, Tooltip,
  Avatar, Row, Col, Statistic, Popconfirm, Input, Select, Progress, message,
} from 'antd';
import {
  UserAddOutlined, TeamOutlined, CheckCircleOutlined,
  StopOutlined, EditOutlined, DeleteOutlined, LockOutlined,
  ReloadOutlined, SafetyOutlined, SearchOutlined,
} from '@ant-design/icons';
import api from '../../api';
import AddUserModal from './AddUserModal';
import EditUserModal from './EditUserModal';
import ChangePasswordModal from './ChangePasswordModal';
import UserPermissionsModal from './UserPermissionsModal';
import { ROLE_META, TOTAL_PERMISSIONS } from './constants';
import { getInitials } from '../../shared/constants';

const { Text } = Typography;

/* Assign a consistent colour per user (based on name initial) */
const AVATAR_COLORS = [
  '#7c3aed','#0d9488','#2563eb','#d97706','#dc2626',
  '#059669','#7c3aed','#0891b2','#c2410c','#4f46e5',
];
function avatarColor(name = '') {
  const code = (name.charCodeAt(0) || 0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[code];
}

export default function Users() {
  const [users, setUsers]             = useState([]);
  const [filtered, setFiltered]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [showAdd, setShowAdd]         = useState(false);
  const [editUser, setEditUser]       = useState(null);
  const [passwordUser, setPasswordUser] = useState(null);
  const [permUser, setPermUser]       = useState(null);

  /* Filters */
  const [search, setSearch]           = useState('');
  const [roleFilter, setRoleFilter]   = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const load = () => {
    setLoading(true);
    api.get('/users').then(r => setUsers(r.data)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  /* Apply filters whenever users/search/filters change */
  useEffect(() => {
    let data = [...users];
    if (search) {
      const q = search.toLowerCase();
      data = data.filter(u =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q)
      );
    }
    if (roleFilter)   data = data.filter(u => u.role === roleFilter);
    if (statusFilter === 'active')   data = data.filter(u => u.is_active);
    if (statusFilter === 'inactive') data = data.filter(u => !u.is_active);
    setFiltered(data);
  }, [users, search, roleFilter, statusFilter]);

  const toggleActive = async (id, is_active) => {
    await api.put(`/users/${id}`, { is_active: !is_active });
    load();
  };

  const deleteUser = async (id) => {
    try {
      await api.delete(`/users/${id}`);
      message.success('User deactivated');
      load();
    } catch {
      message.error('Failed to deactivate user');
    }
  };

  /* Summary counts */
  const counts = {
    total:          users.length,
    admin:          users.filter(u => u.role === 'admin').length,
    accounts_staff: users.filter(u => u.role === 'accounts_staff').length,
    support_staff:  users.filter(u => u.role === 'support_staff').length,
    sales_rep:      users.filter(u => u.role === 'sales_rep').length,
    active:         users.filter(u => u.is_active).length,
    inactive:       users.filter(u => !u.is_active).length,
  };

  const STAT_CARDS = [
    { label: 'TOTAL USERS',       value: counts.total,          color: '#1e3a5f', border: '#1e3a5f'  },
    { label: 'ADMINISTRATORS',    value: counts.admin,           color: '#7c3aed', border: '#7c3aed'  },
    { label: 'ACCOUNTS STAFF',    value: counts.accounts_staff,  color: '#2563eb', border: '#2563eb'  },
    { label: 'SUPPORT STAFF',     value: counts.support_staff,   color: '#0891b2', border: '#0891b2'  },
    { label: 'SALES REPS',        value: counts.sales_rep,       color: '#d97706', border: '#d97706'  },
    { label: 'ACTIVE USERS',      value: counts.active,          color: '#059669', border: '#059669'  },
    { label: 'INACTIVE',          value: counts.inactive,        color: '#ef4444', border: '#ef4444'  },
  ];

  const columns = [
    {
      title: 'USER',
      key: 'user',
      render: (_, r, idx) => (
        <Space>
          <Avatar
            size={36}
            style={{ background: avatarColor(r.name), fontSize: 13, fontWeight: 700, flexShrink: 0 }}
          >
            {getInitials(r.name)}
          </Avatar>
          <div>
            <Text strong style={{ fontSize: 13 }}>{r.name}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: 11 }}>#{idx + 1}</Text>
          </div>
        </Space>
      ),
      sorter: (a, b) => a.name.localeCompare(b.name),
    },
    {
      title: 'EMAIL',
      dataIndex: 'email',
      key: 'email',
      render: v => <Text style={{ fontSize: 12 }}>{v}</Text>,
    },
    {
      title: 'ROLE',
      dataIndex: 'role',
      key: 'role',
      render: v => {
        const meta = ROLE_META[v] || { label: v, color: 'default' };
        return (
          <Tag
            color={meta.color}
            style={{ fontSize: 11, fontWeight: 500, borderRadius: 20, padding: '1px 10px' }}
          >
            {meta.label}
          </Tag>
        );
      },
    },
    {
      title: 'DEPARTMENT',
      dataIndex: 'department',
      key: 'department',
      render: v => <Text style={{ fontSize: 12 }}>{v || '—'}</Text>,
    },
    {
      title: 'MODULE ACCESS',
      key: 'access',
      width: 180,
      render: (_, r) => {
        const count = parseInt(r.permissions_count) || 0;
        const pct   = Math.round((count / TOTAL_PERMISSIONS) * 100);
        return (
          <Tooltip title={`${count} of ${TOTAL_PERMISSIONS} permissions enabled — click to manage`}>
            <div
              style={{ cursor: 'pointer' }}
              onClick={() => setPermUser(r)}
            >
              <Progress
                percent={pct}
                showInfo={false}
                strokeColor="#f59e0b"
                trailColor="#e5e7eb"
                size="small"
                style={{ marginBottom: 2 }}
              />
              <Text style={{ fontSize: 11, color: '#6b7280' }}>{count}/{TOTAL_PERMISSIONS}</Text>
            </div>
          </Tooltip>
        );
      },
    },
    {
      title: 'LAST LOGIN',
      dataIndex: 'last_login',
      key: 'last_login',
      render: v => v
        ? <Text style={{ fontSize: 12 }}>{new Date(v).toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}</Text>
        : <Text type="secondary">—</Text>,
      sorter: (a, b) => new Date(a.last_login || 0) - new Date(b.last_login || 0),
    },
    {
      title: 'STATUS',
      dataIndex: 'is_active',
      key: 'status',
      render: v => v
        ? <Space size={4}><span style={{ width:7,height:7,borderRadius:'50%',background:'#10b981',display:'inline-block' }} /><Text style={{ fontSize:12,color:'#10b981' }}>Active</Text></Space>
        : <Space size={4}><span style={{ width:7,height:7,borderRadius:'50%',background:'#ef4444',display:'inline-block' }} /><Text style={{ fontSize:12,color:'#ef4444' }}>Inactive</Text></Space>,
      filters: [{ text: 'Active', value: true }, { text: 'Inactive', value: false }],
      onFilter: (v, r) => r.is_active === v,
    },
    {
      title: 'ACTIONS',
      key: 'action',
      width: 120,
      render: (_, r) => (
        <Space size={2}>
          <Tooltip title="Edit user">
            <Button size="small" type="text" icon={<EditOutlined />}
              onClick={() => setEditUser(r)} style={{ color: '#6b7280' }} />
          </Tooltip>
          <Tooltip title="Module permissions">
            <Button size="small" type="text" icon={<SafetyOutlined />}
              onClick={() => setPermUser(r)} style={{ color: '#6b7280' }} />
          </Tooltip>
          <Popconfirm
            title="Deactivate this user?"
            onConfirm={() => deleteUser(r.id)}
            okText="Yes" cancelText="No" okButtonProps={{ danger: true }}
          >
            <Tooltip title="Deactivate">
              <Button size="small" type="text" icon={<DeleteOutlined />} style={{ color: '#6b7280' }} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text strong style={{ fontSize: 20, color: '#111827' }}>User Access Management</Text>
        <Button
          type="primary"
          icon={<UserAddOutlined />}
          onClick={() => setShowAdd(true)}
          style={{ background: '#1e3a5f', borderColor: '#1e3a5f', fontWeight: 600 }}
        >
          Add User
        </Button>
      </div>

      {/* Summary stat cards */}
      <Row gutter={[12, 12]}>
        {STAT_CARDS.map(card => (
          <Col xs={12} sm={8} md={6} lg={4} xl={3} key={card.label} style={{ minWidth: 150 }}>
            <Card
              bordered={false}
              bodyStyle={{ padding: '14px 18px' }}
              style={{
                borderTop: `3px solid ${card.border}`,
                boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                borderRadius: 8,
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
                {card.label}
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color: card.value > 0 ? card.color : '#d1d5db', lineHeight: 1.1 }}>
                {card.value}
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Filter bar */}
      <Card bordered={false} bodyStyle={{ padding: '10px 16px' }} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
        <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
          <Space wrap>
            <Input
              placeholder="Search name, email, department..."
              prefix={<SearchOutlined style={{ color: '#9ca3af' }} />}
              value={search}
              onChange={e => setSearch(e.target.value)}
              allowClear
              style={{ width: 240 }}
            />
            <Select
              placeholder="All Roles"
              value={roleFilter || undefined}
              onChange={v => setRoleFilter(v || '')}
              allowClear
              style={{ width: 160 }}
              options={[
                { value: '',               label: 'All Roles'      },
                ...Object.entries(ROLE_META).map(([v, { label }]) => ({ value: v, label })),
              ]}
            />
            <Select
              placeholder="All Status"
              value={statusFilter || undefined}
              onChange={v => setStatusFilter(v || '')}
              allowClear
              style={{ width: 130 }}
              options={[
                { value: '',         label: 'All Status' },
                { value: 'active',   label: 'Active'     },
                { value: 'inactive', label: 'Inactive'   },
              ]}
            />
          </Space>
          <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
        </Space>
      </Card>

      {/* Table */}
      <Card
        bordered={false}
        bodyStyle={{ padding: 0 }}
        style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
      >
        <Table
          columns={columns}
          dataSource={filtered}
          rowKey="id"
          loading={loading}
          size="middle"
          pagination={{ pageSize: 15, showTotal: (t, r) => `${r[0]}–${r[1]} of ${t} users` }}
          scroll={{ x: 980 }}
        />
      </Card>

      {/* Modals */}
      <AddUserModal open={showAdd} onClose={() => { setShowAdd(false); load(); }} />
      <EditUserModal user={editUser} open={!!editUser} onClose={() => { setEditUser(null); load(); }} />
      <ChangePasswordModal user={passwordUser} open={!!passwordUser} onClose={() => setPasswordUser(null)} />
      <UserPermissionsModal user={permUser} open={!!permUser} onClose={() => { setPermUser(null); load(); }} />
    </div>
  );
}
