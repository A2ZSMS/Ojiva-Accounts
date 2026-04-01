import React, { useEffect, useState } from 'react';
import {
  Modal, Form, Input, Select, Row, Col, InputNumber, Space, Typography, message, Collapse,
} from 'antd';
import { EditOutlined, GlobalOutlined } from '@ant-design/icons';
import api from '../../api';

const { Text } = Typography;

export default function EditDetailModal({ customer, open, onClose }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && customer) {
      form.setFieldsValue({
        company_name: customer.company_name,
        contact_person: customer.contact_person,
        mobile: customer.mobile,
        email: customer.email,
        billing_type: customer.billing_type,
        balance_threshold: customer.balance_threshold,
        status: customer.status,
        notes: customer.notes,
        gstin: customer.gstin || '',
        address: customer.address || '',
        city: customer.city || '',
        state: customer.state || '',
        industry: customer.industry || '',
        website: customer.website || '',
      });
    }
  }, [open, customer, form]);

  const submit = async values => {
    setError(''); setSaving(true);
    try {
      await api.put(`/customers/${customer.id}`, values);
      message.success('Customer updated');
      form.resetFields(); onClose();
    } catch (err) { setError(err.response?.data?.error || 'Failed to update'); }
    finally { setSaving(false); }
  };

  return (
    <Modal
      title={<Space><EditOutlined style={{ color: '#0d9488' }} />Edit Customer</Space>}
      open={open} onCancel={onClose} onOk={() => form.submit()}
      okText="Save Changes" confirmLoading={saving}
      okButtonProps={{ style: { background: '#0d9488', borderColor: '#0d9488' } }}
      width={560} destroyOnClose
    >
      <Form form={form} onFinish={submit} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item name="company_name" label="Company Name" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="contact_person" label="Contact Person"><Input /></Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="mobile" label="Mobile"><Input /></Form.Item>
          </Col>
        </Row>
        <Form.Item name="email" label="Email" rules={[{ type: 'email' }]}>
          <Input />
        </Form.Item>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="billing_type" label="Billing Type" rules={[{ required: true }]}>
              <Select options={[{ value: 'prepaid', label: 'Prepaid' }, { value: 'postpaid', label: 'Postpaid' }, { value: 'mixed', label: 'Mixed' }]} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="balance_threshold" label="Balance Threshold">
              <InputNumber min={0} step={100} prefix="₹" style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="status" label="Status" rules={[{ required: true }]}>
              <Select options={[{ value: 'active', label: 'Active' }, { value: 'onboarding', label: 'Onboarding' }, { value: 'inactive', label: 'Inactive' }, { value: 'suspended', label: 'Suspended' }]} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="notes" label="Notes">
          <Input.TextArea rows={3} />
        </Form.Item>
        <Collapse ghost style={{ marginTop: 8 }}>
          <Collapse.Panel header={<Text style={{ fontSize: 12, color: '#6b7280' }}>Business Details (Optional)</Text>} key="biz">
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="gstin" label="GSTIN">
                  <Input placeholder="22AAAAA0000A1Z5" maxLength={20} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="industry" label="Industry">
                  <Input placeholder="e.g. Retail, BFSI, Healthcare" />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name="address" label="Address">
                  <Input.TextArea rows={2} placeholder="Street address" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="city" label="City">
                  <Input placeholder="e.g. Hyderabad" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="state" label="State">
                  <Input placeholder="e.g. Telangana" />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name="website" label="Website">
                  <Input prefix={<GlobalOutlined style={{ color: '#9ca3af' }} />} placeholder="https://www.company.com" />
                </Form.Item>
              </Col>
            </Row>
          </Collapse.Panel>
        </Collapse>
        {error && <Text type="danger" style={{ fontSize: 12 }}>{error}</Text>}
      </Form>
    </Modal>
  );
}
