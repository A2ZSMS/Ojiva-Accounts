import React, { useEffect, useState } from 'react';
import {
  Modal, Form, Select, Space, Typography, message,
} from 'antd';
import { EditOutlined } from '@ant-design/icons';
import api from '../../api';
import { ALL_SERVICES } from '../../shared/constants';

const { Text } = Typography;

export default function EditServicesModal({ customer, open, onClose }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && customer) {
      form.setFieldsValue({ services: (customer.services||[]).map(s => s.service_type) });
    }
  }, [open, customer, form]);

  const submit = async values => {
    setError(''); setSaving(true);
    try {
      await api.put(`/customers/${customer.id}/services`, { services: values.services });
      message.success('Services updated');
      form.resetFields(); onClose();
    } catch (err) { setError(err.response?.data?.error || 'Failed to update services'); }
    finally { setSaving(false); }
  };

  return (
    <Modal
      title={<Space><EditOutlined style={{ color:'#0d9488' }} />Edit Services</Space>}
      open={open} onCancel={onClose} onOk={() => form.submit()}
      okText="Save Services" confirmLoading={saving}
      okButtonProps={{ style:{ background:'#0d9488', borderColor:'#0d9488' } }}
      width={440} destroyOnClose
    >
      <Form form={form} onFinish={submit} layout="vertical" style={{ marginTop:16 }}>
        <Form.Item name="services" label="Active Services">
          <Select
            mode="multiple"
            placeholder="Select services"
            options={ALL_SERVICES.map(s => ({ value:s, label:s }))}
            style={{ width:'100%' }}
          />
        </Form.Item>
        {error && <Text type="danger" style={{ fontSize:12 }}>{error}</Text>}
      </Form>
    </Modal>
  );
}
