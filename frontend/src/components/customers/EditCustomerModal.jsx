import React, { useEffect, useState } from 'react';
import {
  Modal, Form, Input, Select, Tag, Row, Col, InputNumber, message,
} from 'antd';
import api from '../../api';
import { ALL_SERVICES, ALL_STATUSES, SERVICE_COLOR } from '../../shared/constants';

export default function EditCustomerModal({ open, customer, onClose }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (customer) {
      form.setFieldsValue(customer);
    }
  }, [customer, form]);

  const submit = async (values) => {
    setSaving(true);
    try {
      await api.put('/customers/' + customer.id, values);
      message.success('Customer updated successfully');
      onClose();
    } catch (err) {
      Modal.error({ title: 'Error', content: err.response?.data?.error || 'Failed to update' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Edit Customer"
      onCancel={onClose}
      onOk={() => form.submit()}
      okText="Save Changes"
      confirmLoading={saving}
      width={560}
      okButtonProps={{ type: 'primary' }}
    >
      <Form form={form} layout="vertical" onFinish={submit}>
        <Row gutter={12}>
          <Col span={24}>
            <Form.Item name="company_name" label="Company Name" rules={[{ required: true }]}>
              <Input placeholder="Acme Pvt Ltd" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="contact_person" label="Contact Person">
              <Input placeholder="Full name" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="mobile" label="Mobile">
              <Input placeholder="+91 9XXXXXXXXX" />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item name="email" label="Email" rules={[{ type: 'email' }]}>
              <Input placeholder="contact@company.com" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="billing_type" label="Billing Type">
              <Select options={[{ value: 'prepaid', label: 'Prepaid' }, { value: 'postpaid', label: 'Postpaid' }, { value: 'mixed', label: 'Mixed' }]} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="balance_threshold" label="Balance Alert Threshold (₹)">
              <InputNumber style={{ width: '100%' }} min={0} formatter={v => `₹ ${v}`} parser={v => v?.replace('₹ ', '')} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="status" label="Status">
              <Select options={ALL_STATUSES.map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))} />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item name="services" label="Services">
              <Select
                mode="multiple"
                placeholder="Select services"
                options={ALL_SERVICES.map(s => ({
                  value: s,
                  label: <Tag color={SERVICE_COLOR[s]}>{s}</Tag>,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item name="notes" label="Notes">
              <Input.TextArea rows={2} placeholder="Any additional notes…" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}
