import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, Select, Space, Tag, Typography } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import api from '../../api';
import { ROLE_META } from './constants';

const { Text } = Typography;

export default function EditUserModal({ user, open, onClose }) {
  const [form]    = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  useEffect(() => {
    if (user && open) {
      form.setFieldsValue({ name: user.name, email: user.email, role: user.role });
    }
  }, [user, open, form]);

  const submit = async values => {
    setError(''); setSaving(true);
    try { await api.put(`/users/${user.id}`, values); form.resetFields(); onClose(); }
    catch (err) { setError(err.response?.data?.error || 'Failed to update user'); }
    finally { setSaving(false); }
  };

  return (
    <Modal
      title={<Space><EditOutlined />Edit User</Space>}
      open={open}
      onCancel={() => { form.resetFields(); setError(''); onClose(); }}
      onOk={() => form.submit()}
      okText="Save Changes"
      confirmLoading={saving}
      okButtonProps={{ style: { background: '#0d9488', borderColor: '#0d9488' } }}
      width={480}
      destroyOnClose
    >
      <Form form={form} onFinish={submit} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item name="name" label="Full Name" rules={[{ required: true, message: 'Name is required' }]}>
          <Input placeholder="e.g. Priya Sharma" />
        </Form.Item>
        <Form.Item name="email" label="Email Address" rules={[{ required: true, type: 'email' }]}>
          <Input placeholder="priya@ojiva.ai" />
        </Form.Item>
        <Form.Item name="role" label="Role" rules={[{ required: true }]}>
          <Select
            options={Object.entries(ROLE_META).map(([value, { label, color }]) => ({
              value,
              label: <Tag color={color} style={{ marginRight: 0 }}>{label}</Tag>,
            }))}
          />
        </Form.Item>
        {error && <Text type="danger">{error}</Text>}
      </Form>
    </Modal>
  );
}
