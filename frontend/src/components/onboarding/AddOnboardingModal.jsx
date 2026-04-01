import React, { useState } from 'react';
import { Modal, Form, Input, Select, Space, Tag, Typography } from 'antd';
import { RocketOutlined } from '@ant-design/icons';
import api from '../../api';

const { Text } = Typography;

const ALL_SERVICES = ['SMS','RCS','WABA','Voice','Chatbot','AI_Agent'];

export default function AddOnboardingModal({ open, customers, users, onClose }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const submit = async values => {
    setError(''); setSaving(true);
    try {
      await api.post('/onboarding', values);
      form.resetFields();
      onClose();
    } catch (err) { setError(err.response?.data?.error || 'Failed to create record'); }
    finally { setSaving(false); }
  };

  return (
    <Modal
      title={<Space><RocketOutlined />Add Onboarding Record</Space>}
      open={open}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText="Create Record"
      confirmLoading={saving}
      okButtonProps={{ style: { background: '#0d9488', borderColor: '#0d9488' } }}
      width={500}
      destroyOnClose
    >
      <Form form={form} onFinish={submit} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item name="customer_id" label="Customer" rules={[{ required: true, message: 'Select a customer' }]}>
          <Select
            showSearch
            placeholder="Search and select customer"
            optionFilterProp="label"
            options={customers.map(c => ({ value: c.id, label: `${c.company_name} (${c.customer_id})` }))}
          />
        </Form.Item>
        <Form.Item name="service_type" label="Service Type" rules={[{ required: true }]}>
          <Select
            placeholder="Select service"
            options={ALL_SERVICES.map(s => ({ value: s, label: <Tag color="blue" style={{ marginRight: 0 }}>{s}</Tag> }))}
          />
        </Form.Item>
        <Form.Item name="assigned_to" label="Assign To">
          <Select
            allowClear
            placeholder="Select team member"
            options={users.filter(u => u.role !== 'sales_rep').map(u => ({ value: u.id, label: u.name }))}
          />
        </Form.Item>
        <Form.Item name="notes" label="Notes">
          <Input.TextArea rows={2} placeholder="Optional notes…" />
        </Form.Item>
        {error && <Text type="danger">{error}</Text>}
      </Form>
    </Modal>
  );
}
