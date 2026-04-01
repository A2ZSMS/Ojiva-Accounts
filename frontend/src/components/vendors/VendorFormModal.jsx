import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, Select, Tag, Typography, Row, Col, Divider } from 'antd';
import { ShopOutlined, EditOutlined } from '@ant-design/icons';
import api from '../../api';

const { Text } = Typography;

const ALL_SERVICES = ['SMS', 'RCS', 'WABA', 'Voice', 'Chatbot', 'AI_Agent'];
const SVC_COLORS   = { SMS: 'cyan', RCS: 'geekblue', WABA: 'gold', Voice: 'blue', Chatbot: 'purple', AI_Agent: 'magenta' };

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Delhi','Jammu & Kashmir','Ladakh',
  'Andaman & Nicobar','Chandigarh','Dadra & Nagar Haveli','Daman & Diu',
  'Lakshadweep','Puducherry',
];

export default function VendorFormModal({ open, editingVendor, onClose }) {
  const [form]          = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const isEdit = !!editingVendor;

  useEffect(() => {
    if (open && editingVendor) {
      form.setFieldsValue({
        name:           editingVendor.name,
        company_name:   editingVendor.company_name,
        contact_person: editingVendor.contact_person,
        phone:          editingVendor.phone,
        email:          editingVendor.email,
        gstin:          editingVendor.gstin,
        address:        editingVendor.address,
        city:           editingVendor.city,
        state:          editingVendor.state,
        website:        editingVendor.website,
        notes:          editingVendor.notes,
        services:       editingVendor.services || [],
      });
    } else if (open) {
      form.resetFields();
    }
  }, [open, editingVendor, form]);

  const submit = async (values) => {
    setError('');
    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/vendors/${editingVendor.id}`, values);
      } else {
        await api.post('/vendors', values);
      }
      form.resetFields();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || `Failed to ${isEdit ? 'update' : 'add'} vendor`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {isEdit ? <EditOutlined /> : <ShopOutlined />}
          <span>{isEdit ? 'Edit Vendor' : 'Add Vendor'}</span>
        </div>
      }
      open={open}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={isEdit ? 'Update Vendor' : 'Add Vendor'}
      confirmLoading={saving}
      okButtonProps={{ style: { background: '#0d9488', borderColor: '#0d9488' } }}
      width={680}
      destroyOnClose
    >
      <Form form={form} onFinish={submit} layout="vertical" style={{ marginTop: 12 }}>

        <Divider orientation="left" orientationMargin={0} style={{ fontSize: 12, color: '#6b7280', marginTop: 0 }}>
          Basic Information
        </Divider>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="Vendor / Brand Name" rules={[{ required: true, message: 'Required' }]}>
              <Input placeholder="e.g. Pinnacle Telecom" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="company_name" label="Registered Company Name">
              <Input placeholder="e.g. Pinnacle Telecom Pvt Ltd" />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" orientationMargin={0} style={{ fontSize: 12, color: '#6b7280' }}>
          Contact Details
        </Divider>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="contact_person" label="Contact Person">
              <Input placeholder="e.g. Ramesh Kumar" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="phone"
              label="Phone Number"
              rules={[{ pattern: /^[+\d\s\-()]{7,20}$/, message: 'Enter a valid phone number' }]}
            >
              <Input placeholder="+91 98765 43210" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="email"
              label="Email Address"
              rules={[{ type: 'email', message: 'Enter a valid email' }]}
            >
              <Input placeholder="vendor@example.com" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="website" label="Website">
              <Input placeholder="https://vendor.com" />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" orientationMargin={0} style={{ fontSize: 12, color: '#6b7280' }}>
          GST & Address
        </Divider>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="gstin"
              label="GSTIN"
              rules={[{ pattern: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, message: 'Enter a valid 15-char GSTIN' }]}
            >
              <Input placeholder="e.g. 36AABCO1234A1ZX" style={{ fontFamily: 'monospace', textTransform: 'uppercase' }} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="city" label="City">
              <Input placeholder="e.g. Hyderabad" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="state" label="State">
              <Select
                showSearch
                placeholder="Select state"
                options={INDIAN_STATES.map(s => ({ value: s, label: s }))}
                filterOption={(input, opt) => opt.label.toLowerCase().includes(input.toLowerCase())}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="address" label="Full Address">
              <Input placeholder="Street, Area" />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" orientationMargin={0} style={{ fontSize: 12, color: '#6b7280' }}>
          Services & Notes
        </Divider>

        <Form.Item name="services" label="Services Supported" initialValue={[]}>
          <Select
            mode="multiple"
            placeholder="Select services this vendor handles"
            options={ALL_SERVICES.map(s => ({
              value: s,
              label: <Tag color={SVC_COLORS[s]} style={{ marginRight: 0 }}>{s}</Tag>,
            }))}
          />
        </Form.Item>

        <Form.Item name="notes" label="Notes / Remarks">
          <Input.TextArea rows={2} placeholder="Any additional details about this vendor…" />
        </Form.Item>

        {error && <Text type="danger" style={{ fontSize: 12 }}>{error}</Text>}
      </Form>
    </Modal>
  );
}
