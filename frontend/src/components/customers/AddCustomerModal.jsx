import React, { useState } from 'react';
import {
  Modal, Form, Input, Select, Tag, Row, Col, InputNumber, Collapse, Typography,
} from 'antd';
import { GlobalOutlined } from '@ant-design/icons';
import api from '../../api';
import { ALL_SERVICES, SERVICE_COLOR } from '../../shared/constants';

const { Text } = Typography;

export default function AddCustomerModal({ salesReps, onClose }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const submit = async values => {
    setSaving(true);
    try {
      await api.post('/customers', {
        ...values,
        services: values.services || [],
        balance_threshold: values.balance_threshold || 500,
      });
      onClose();
    } catch (err) {
      Modal.error({ title: 'Error', content: err.response?.data?.error || 'Failed to save' });
    } finally { setSaving(false); }
  };

  return (
    <Modal
      open
      title="Add New Customer"
      onCancel={onClose}
      onOk={() => form.submit()}
      okText="Add Customer"
      confirmLoading={saving}
      width={560}
      okButtonProps={{ type: 'primary' }}
    >
      <Form form={form} layout="vertical" onFinish={submit} initialValues={{ billing_type: 'prepaid', balance_threshold: 500 }}>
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
          {salesReps.length > 0 && (
            <Col span={24}>
              <Form.Item name="assigned_sales_rep" label="Assigned Sales Rep">
                <Select allowClear placeholder="— Unassigned —"
                  options={salesReps.map(u => ({ value: u.id, label: u.name }))} />
              </Form.Item>
            </Col>
          )}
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
          <Col span={24}>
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
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}
