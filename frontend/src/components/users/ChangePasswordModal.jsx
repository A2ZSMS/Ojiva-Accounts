import React, { useState } from 'react';
import { Modal, Form, Input, Space, Typography } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import api from '../../api';

const { Text } = Typography;

export default function ChangePasswordModal({ user, open, onClose }) {
  const [form]    = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const submit = async (values) => {
    setError(''); setSaving(true);
    try {
      await api.put(`/users/${user.id}`, { password: values.new_password });
      form.resetFields();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={<Space><LockOutlined />Change Password</Space>}
      open={open}
      onCancel={() => { form.resetFields(); setError(''); onClose(); }}
      onOk={() => form.submit()}
      okText="Update Password"
      confirmLoading={saving}
      okButtonProps={{ style: { background: '#0d9488', borderColor: '#0d9488' } }}
      width={400}
      destroyOnClose
    >
      <Form form={form} onFinish={submit} layout="vertical" style={{ marginTop: 16 }}>
        {user && (
          <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
            Set a new password for <Text strong>{user.name}</Text>
          </Text>
        )}
        <Form.Item
          name="new_password"
          label="New Password"
          rules={[{ required: true, min: 8, message: 'At least 8 characters' }]}
        >
          <Input.Password placeholder="Min 8 characters" />
        </Form.Item>
        <Form.Item
          name="confirm_password"
          label="Confirm Password"
          dependencies={['new_password']}
          rules={[
            { required: true, message: 'Please confirm the password' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('new_password') === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error('Passwords do not match'));
              },
            }),
          ]}
        >
          <Input.Password placeholder="Confirm new password" />
        </Form.Item>
        {error && <Text type="danger">{error}</Text>}
      </Form>
    </Modal>
  );
}
