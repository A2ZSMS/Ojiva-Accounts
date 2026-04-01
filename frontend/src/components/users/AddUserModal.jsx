import React, { useState } from 'react';
import {
  Modal, Form, Input, Select, Space, Tag, Typography,
  Tabs, Alert, Button, Checkbox, Divider, message,
} from 'antd';
import { UserAddOutlined, SafetyOutlined, ReloadOutlined } from '@ant-design/icons';
import api from '../../api';
import {
  ROLE_META, MODULE_GROUPS, ALL_MODULES, DEFAULT_PERMISSIONS,
  TOTAL_PERMISSIONS, emptyPermissions,
} from './constants';

const { Text } = Typography;

const CRUD_COLS = [
  { key: 'can_view',   label: 'View'   },
  { key: 'can_create', label: 'Create' },
  { key: 'can_edit',   label: 'Edit'   },
  { key: 'can_delete', label: 'Delete' },
];

function countEnabled(perms) {
  return ALL_MODULES.reduce((sum, mod) => {
    const p = perms[mod] || {};
    return sum + (p.can_view?1:0) + (p.can_create?1:0) + (p.can_edit?1:0) + (p.can_delete?1:0);
  }, 0);
}

export default function AddUserModal({ open, onClose }) {
  const [form]      = Form.useForm();
  const [saving, setSaving]         = useState(false);
  const [error, setError]           = useState('');
  const [activeTab, setActiveTab]   = useState('basic');
  const [permissions, setPermissions] = useState(DEFAULT_PERMISSIONS.support_staff
    ? { ...DEFAULT_PERMISSIONS.support_staff }
    : emptyPermissions()
  );

  /* When role changes, auto-populate default permissions */
  const handleRoleChange = (role) => {
    const defaults = DEFAULT_PERMISSIONS[role];
    if (defaults) setPermissions({ ...defaults });
  };

  const resetToRole = () => {
    const role = form.getFieldValue('role') || 'support_staff';
    const defaults = DEFAULT_PERMISSIONS[role];
    if (defaults) setPermissions({ ...defaults });
    message.success('Reset to role defaults');
  };

  const toggle = (module, field, value) => {
    setPermissions(prev => ({ ...prev, [module]: { ...prev[module], [field]: value } }));
  };

  const toggleFull = (module, value) => {
    setPermissions(prev => ({
      ...prev,
      [module]: { can_view: value, can_create: value, can_edit: value, can_delete: value },
    }));
  };

  const setGroupAll = (group, value) => {
    setPermissions(prev => {
      const next = { ...prev };
      group.modules.forEach(m => {
        next[m.key] = { can_view: value, can_create: value, can_edit: value, can_delete: value };
      });
      return next;
    });
  };

  const isFull = (mod) => {
    const p = permissions[mod] || {};
    return p.can_view && p.can_create && p.can_edit && p.can_delete;
  };

  const isIndeterminate = (mod) => {
    const p = permissions[mod] || {};
    const vals = [p.can_view, p.can_create, p.can_edit, p.can_delete];
    return vals.some(Boolean) && !vals.every(Boolean);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setError(''); setSaving(true);
      await api.post('/users', { ...values, permissions });
      form.resetFields();
      setPermissions({ ...DEFAULT_PERMISSIONS.support_staff });
      setActiveTab('basic');
      onClose();
    } catch (err) {
      if (err.errorFields) {
        setActiveTab('basic');
        return;
      }
      setError(err.response?.data?.error || 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    form.resetFields();
    setPermissions({ ...DEFAULT_PERMISSIONS.support_staff });
    setActiveTab('basic');
    setError('');
    onClose();
  };

  const enabledCount = countEnabled(permissions);

  const tabItems = [
    {
      key: 'basic',
      label: <Space size={6}><UserAddOutlined />Basic Info</Space>,
      children: (
        <Form
          form={form}
          layout="vertical"
          style={{ marginTop: 8 }}
          initialValues={{ role: 'support_staff' }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
            <Form.Item
              name="name" label="Full Name"
              rules={[{ required: true, message: 'Name is required' }]}
            >
              <Input placeholder="e.g. Priya Sharma" />
            </Form.Item>
            <Form.Item
              name="email" label="Email Address"
              rules={[{ required: true, type: 'email', message: 'Valid email required' }]}
            >
              <Input placeholder="priya@ojiva.ai" />
            </Form.Item>
            <Form.Item
              name="password" label="Password"
              rules={[{ required: true, min: 8, message: 'Min 8 characters' }]}
            >
              <Input.Password placeholder="Min 8 characters" />
            </Form.Item>
            <Form.Item
              name="role" label="Role"
              rules={[{ required: true }]}
            >
              <Select
                onChange={handleRoleChange}
                options={Object.entries(ROLE_META).map(([value, { label, color }]) => ({
                  value,
                  label: <Tag color={color} style={{ marginRight: 0 }}>{label}</Tag>,
                }))}
              />
            </Form.Item>
            <Form.Item name="department" label="Department">
              <Select
                placeholder="Select department"
                options={[
                  { value: 'Management',  label: 'Management'  },
                  { value: 'Finance',     label: 'Finance'     },
                  { value: 'Operations',  label: 'Operations'  },
                  { value: 'Sales',       label: 'Sales'       },
                  { value: 'HR',          label: 'HR'          },
                  { value: 'Technology',  label: 'Technology'  },
                ]}
              />
            </Form.Item>
          </div>
          {error && <Alert message={error} type="error" showIcon style={{ marginTop: 4 }} />}
        </Form>
      ),
    },
    {
      key: 'permissions',
      label: <Space size={6}><SafetyOutlined />Module Permissions</Space>,
      children: (
        <div>
          {/* Info bar */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            background: '#f0f9ff', border: '1px solid #bae6fd',
            borderRadius: 6, padding: '8px 14px', marginBottom: 14,
          }}>
            <Text style={{ fontSize: 12, color: '#0369a1' }}>
              Customize access per module. Changes override the role default.
            </Text>
            <Button
              size="small"
              icon={<ReloadOutlined />}
              onClick={resetToRole}
              style={{ fontSize: 11 }}
            >
              Reset to Role Default
            </Button>
          </div>

          {/* Legend */}
          <Space size={16} style={{ marginBottom: 12 }}>
            {CRUD_COLS.map(c => (
              <Space key={c.key} size={4}>
                <Checkbox checked style={{ pointerEvents: 'none' }} />
                <Text style={{ fontSize: 11, color: '#374151' }}>{c.label.toLowerCase()}</Text>
              </Space>
            ))}
            <Space size={4}>
              <span style={{ display:'inline-block', width:12, height:12, background:'#f59e0b', borderRadius:2 }} />
              <Text style={{ fontSize: 11, color: '#374151' }}>full access ({enabledCount}/{TOTAL_PERMISSIONS})</Text>
            </Space>
          </Space>

          {/* Module groups */}
          {MODULE_GROUPS.map(group => (
            <div key={group.key} style={{ marginBottom: 14 }}>
              {/* Section header */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: '#1e3a5f', borderRadius: '6px 6px 0 0', padding: '7px 14px',
              }}>
                <Text strong style={{ color: '#fff', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  {group.label}
                </Text>
                <Space size={6}>
                  <Button
                    size="small"
                    style={{ fontSize: 10, height: 22, padding: '0 8px', background: '#0d9488', borderColor: '#0d9488', color: '#fff' }}
                    onClick={() => setGroupAll(group, true)}
                  >
                    All On
                  </Button>
                  <Button
                    size="small"
                    style={{ fontSize: 10, height: 22, padding: '0 8px', background: '#475569', borderColor: '#475569', color: '#fff' }}
                    onClick={() => setGroupAll(group, false)}
                  >
                    All Off
                  </Button>
                </Space>
              </div>

              {/* Column headers */}
              <div style={{
                display: 'grid', gridTemplateColumns: '1fr 70px 70px 70px 70px 55px',
                background: '#f8fafc', padding: '5px 14px',
                borderLeft: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0',
                borderBottom: '1px solid #e2e8f0',
              }}>
                <Text style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>Module</Text>
                {CRUD_COLS.map(c => (
                  <Text key={c.key} style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textAlign: 'center' }}>{c.label}</Text>
                ))}
                <Text style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textAlign: 'center' }}>Full</Text>
              </div>

              {/* Module rows */}
              {group.modules.map((mod, idx) => {
                const p = permissions[mod.key] || {};
                const full = isFull(mod.key);
                const isLast = idx === group.modules.length - 1;
                return (
                  <div
                    key={mod.key}
                    style={{
                      display: 'grid', gridTemplateColumns: '1fr 70px 70px 70px 70px 55px',
                      padding: '8px 14px',
                      background: full ? '#fffbeb' : '#fff',
                      borderLeft: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0',
                      borderBottom: isLast ? '1px solid #e2e8f0' : '1px solid #f1f5f9',
                      borderRadius: isLast ? '0 0 6px 6px' : 0,
                    }}
                  >
                    <Text style={{ fontSize: 12, color: '#1e293b', alignSelf: 'center' }}>{mod.label}</Text>
                    {CRUD_COLS.map(c => (
                      <div key={c.key} style={{ display:'flex', justifyContent:'center', alignItems:'center' }}>
                        <Checkbox
                          checked={!!p[c.key]}
                          onChange={e => toggle(mod.key, c.key, e.target.checked)}
                        />
                      </div>
                    ))}
                    <div style={{ display:'flex', justifyContent:'center', alignItems:'center' }}>
                      <Checkbox
                        checked={full}
                        indeterminate={isIndeterminate(mod.key)}
                        onChange={e => toggleFull(mod.key, e.target.checked)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <Modal
      title={<Space><UserAddOutlined />Add New User</Space>}
      open={open}
      onCancel={handleClose}
      width={700}
      destroyOnClose
      footer={
        <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
          <Button onClick={handleClose}>Cancel</Button>
          <Button
            type="primary"
            loading={saving}
            onClick={handleSubmit}
            style={{ background: '#1e3a5f', borderColor: '#1e3a5f' }}
          >
            Create User
          </Button>
        </Space>
      }
    >
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={tabItems}
        style={{ marginTop: 4 }}
      />
    </Modal>
  );
}
