import React, { useEffect, useState } from 'react';
import {
  Modal, Button, Space, Typography, Alert, Divider,
  Checkbox, Spin, message, Tooltip,
} from 'antd';
import { SafetyOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import api from '../../api';
import { ROLE_META, MODULE_GROUPS, ALL_MODULES, DEFAULT_PERMISSIONS, TOTAL_PERMISSIONS, emptyPermissions } from './constants';

const { Text } = Typography;

const CRUD_COLS = [
  { key: 'can_view',   label: 'View'   },
  { key: 'can_create', label: 'Create' },
  { key: 'can_edit',   label: 'Edit'   },
  { key: 'can_delete', label: 'Delete' },
];

/* Compute total enabled permissions count */
function countEnabled(perms) {
  return ALL_MODULES.reduce((sum, mod) => {
    const p = perms[mod] || {};
    return sum + (p.can_view?1:0) + (p.can_create?1:0) + (p.can_edit?1:0) + (p.can_delete?1:0);
  }, 0);
}

export default function UserPermissionsModal({ user, open, onClose }) {
  const [permissions, setPermissions] = useState(emptyPermissions());
  const [original, setOriginal]       = useState(emptyPermissions());
  const [loading, setLoading]         = useState(false);
  const [saving, setSaving]           = useState(false);
  const [resetting, setResetting]     = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setLoading(true);
    api.get(`/users/${user.id}/permissions`)
      .then(r => { setPermissions(r.data); setOriginal(r.data); })
      .catch(() => message.error('Failed to load permissions'))
      .finally(() => setLoading(false));
  }, [open, user]);

  /* Toggle a single CRUD bit */
  const toggle = (module, field, value) => {
    setPermissions(prev => ({
      ...prev,
      [module]: { ...prev[module], [field]: value },
    }));
  };

  /* Toggle "Full" (all 4 bits) for a single module */
  const toggleFull = (module, value) => {
    setPermissions(prev => ({
      ...prev,
      [module]: { can_view: value, can_create: value, can_edit: value, can_delete: value },
    }));
  };

  /* All On / All Off for a group */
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

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/users/${user.id}/permissions`, { permissions });
      message.success('Permissions saved');
      setOriginal({ ...permissions });
      onClose();
    } catch {
      message.error('Failed to save permissions');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await api.post(`/users/${user.id}/permissions/reset`);
      const r = await api.get(`/users/${user.id}/permissions`);
      setPermissions(r.data);
      setOriginal(r.data);
      message.success('Reset to role defaults');
    } catch {
      message.error('Failed to reset');
    } finally {
      setResetting(false);
    }
  };

  const hasChanges = JSON.stringify(permissions) !== JSON.stringify(original);
  const enabledCount = countEnabled(permissions);
  const roleMeta = ROLE_META[user?.role] || { label: user?.role, color: 'default' };

  if (!user) return null;

  return (
    <Modal
      title={
        <Space>
          <SafetyOutlined style={{ color: '#0d9488' }} />
          <span>Module Permissions</span>
          <Text type="secondary" style={{ fontSize: 12, fontWeight: 400 }}>
            — {user.name}
          </Text>
        </Space>
      }
      open={open}
      onCancel={() => { setPermissions({ ...original }); onClose(); }}
      width={760}
      destroyOnClose
      bodyStyle={{ padding: '16px 24px', maxHeight: '70vh', overflowY: 'auto' }}
      footer={
        <Space style={{ width: '100%', justifyContent: 'space-between' }}>
          <Button icon={<ReloadOutlined />} loading={resetting} onClick={handleReset}>
            Reset to Role Default
          </Button>
          <Space>
            <Button onClick={() => { setPermissions({ ...original }); onClose(); }}>Cancel</Button>
            <Button
              type="primary"
              icon={<SaveOutlined />}
              loading={saving}
              onClick={handleSave}
              disabled={!hasChanges}
              style={{ background: '#0d9488', borderColor: '#0d9488' }}
            >
              Save Permissions
            </Button>
          </Space>
        </Space>
      }
    >
      {/* Info bar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 6,
        padding: '8px 14px', marginBottom: 14, fontSize: 12,
      }}>
        <Text style={{ fontSize: 12 }}>
          Customize access per module. Changes override the role default.
        </Text>
        <Space size={16}>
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
      </div>

      {hasChanges && (
        <Alert message="You have unsaved changes" type="warning" showIcon style={{ marginBottom: 12, fontSize: 12 }} />
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}><Spin size="large" /></div>
      ) : (
        MODULE_GROUPS.map(group => (
          <div key={group.key} style={{ marginBottom: 16 }}>
            {/* Section header */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: '#1e3a5f', borderRadius: '6px 6px 0 0',
              padding: '8px 14px',
            }}>
              <Text strong style={{ color: '#fff', fontSize: 12, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                {group.label}
              </Text>
              <Space size={6}>
                <Button
                  size="small"
                  style={{ fontSize: 11, height: 24, padding: '0 10px', background: '#0d9488', borderColor: '#0d9488', color: '#fff' }}
                  onClick={() => setGroupAll(group, true)}
                >
                  All On
                </Button>
                <Button
                  size="small"
                  style={{ fontSize: 11, height: 24, padding: '0 10px', background: '#475569', borderColor: '#475569', color: '#fff' }}
                  onClick={() => setGroupAll(group, false)}
                >
                  All Off
                </Button>
              </Space>
            </div>

            {/* Column headers */}
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 80px 80px 80px 80px 60px',
              background: '#f8fafc', borderLeft: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0',
              padding: '6px 14px', borderBottom: '1px solid #e2e8f0',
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
              const indeterminate = isIndeterminate(mod.key);
              const isLast = idx === group.modules.length - 1;
              return (
                <div
                  key={mod.key}
                  style={{
                    display: 'grid', gridTemplateColumns: '1fr 80px 80px 80px 80px 60px',
                    padding: '10px 14px',
                    background: full ? '#fffbeb' : '#fff',
                    borderLeft: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0',
                    borderBottom: isLast ? '1px solid #e2e8f0' : '1px solid #f1f5f9',
                    borderRadius: isLast ? '0 0 6px 6px' : 0,
                    transition: 'background 0.15s',
                  }}
                >
                  <Text style={{ fontSize: 13, color: '#1e293b', alignSelf: 'center' }}>{mod.label}</Text>
                  {CRUD_COLS.map(c => (
                    <div key={c.key} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                      <Checkbox
                        checked={!!p[c.key]}
                        onChange={e => toggle(mod.key, c.key, e.target.checked)}
                      />
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <Checkbox
                      checked={full}
                      indeterminate={indeterminate}
                      onChange={e => toggleFull(mod.key, e.target.checked)}
                      style={{ accentColor: '#f59e0b' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ))
      )}
    </Modal>
  );
}
