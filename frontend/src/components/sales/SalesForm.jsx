import React, { useEffect, useState } from 'react';
import {
  Card, Form, Input, Select, Button, Alert, Table, Tag, Badge,
  Typography, Space, Row, Col,
} from 'antd';
import {
  SendOutlined, HistoryOutlined, CheckCircleOutlined,
} from '@ant-design/icons';
import api from '../../api';

const { Text, Title, Paragraph } = Typography;

const SERVICES = ['SMS', 'RCS', 'WABA', 'Voice', 'Chatbot', 'AI_Agent'];
const SVC_COLORS = { SMS: 'cyan', RCS: 'geekblue', WABA: 'gold', Voice: 'blue', Chatbot: 'purple', AI_Agent: 'magenta' };
const STATUS_COLOR = { pending: 'warning', processing: 'processing', completed: 'success', rejected: 'error' };

export default function SalesForm() {
  const [form]        = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess]       = useState(false);
  const [error, setError]           = useState('');
  const [myRequests, setMyRequests] = useState([]);

  const loadRequests = () => api.get('/onboarding-requests').then(r => setMyRequests(r.data));

  useEffect(() => { loadRequests(); }, []);

  const submit = async values => {
    setError(''); setSubmitting(true);
    try {
      await api.post('/onboarding-requests', values);
      form.resetFields();
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit request');
    } finally { setSubmitting(false); }
  };

  const columns = [
    { title: 'Company', dataIndex: 'company_name', key: 'company', render: v => <Text strong>{v}</Text> },
    {
      title: 'Services',
      dataIndex: 'services_interested',
      key: 'services',
      render: v => (
        <Space size={4} wrap>
          {(v || []).map(s => <Tag key={s} color={SVC_COLORS[s] || 'default'} style={{ fontSize: 11, margin: 0 }}>{s}</Tag>)}
        </Space>
      ),
    },
    {
      title: 'Submitted',
      dataIndex: 'created_at',
      key: 'date',
      render: v => <Text type="secondary" style={{ fontSize: 12 }}>{new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: v => <Badge status={STATUS_COLOR[v] || 'default'} text={<Text style={{ fontSize: 12, textTransform: 'capitalize' }}>{v}</Text>} />,
    },
  ];

  return (
    <div style={{ maxWidth: 720, display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Submission Form */}
      <Card
        bordered={false}
        style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}
        title={
          <div>
            <Title level={5} style={{ margin: 0 }}>Submit New Customer Interest</Title>
            <Paragraph type="secondary" style={{ margin: 0, fontSize: 13, fontWeight: 400 }}>
              Fill in the details of a prospect who has shown interest. The support team will be notified immediately.
            </Paragraph>
          </div>
        }
      >
        {success && (
          <Alert
            type="success"
            icon={<CheckCircleOutlined />}
            message="Request submitted successfully! The support team has been notified."
            showIcon
            style={{ marginBottom: 16, borderRadius: 8 }}
          />
        )}
        {error && (
          <Alert type="error" message={error} showIcon style={{ marginBottom: 16, borderRadius: 8 }} />
        )}

        <Form
          form={form}
          onFinish={submit}
          layout="vertical"
          size="middle"
        >
          <Form.Item name="company_name" label="Company Name" rules={[{ required: true, message: 'Company name is required' }]}>
            <Input placeholder="ABC Technologies Pvt Ltd" />
          </Form.Item>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="contact_person" label="Contact Person">
                <Input placeholder="Full name" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="mobile" label="Mobile">
                <Input placeholder="+91 9XXXXXXXXX" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Enter a valid email' }]}>
            <Input placeholder="contact@company.com" />
          </Form.Item>

          <Form.Item name="services_interested" label="Services Interested In" initialValue={[]}>
            <Select
              mode="multiple"
              placeholder="Select services"
              options={SERVICES.map(s => ({
                value: s,
                label: <Tag color={SVC_COLORS[s]} style={{ marginRight: 0 }}>{s}</Tag>,
              }))}
            />
          </Form.Item>

          <Form.Item name="estimated_volume" label="Estimated Monthly Volume / Budget">
            <Input placeholder="e.g. 1 lakh SMS/month, budget ₹20,000" />
          </Form.Item>

          <Form.Item name="notes" label="Notes / Additional Context">
            <Input.TextArea rows={3} placeholder="Any specific requirements, timeline, or context…" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              icon={<SendOutlined />}
              block
              style={{ background: '#0d9488', borderColor: '#0d9488' }}
            >
              {submitting ? 'Submitting…' : 'Submit Request'}
            </Button>
          </Form.Item>
        </Form>
      </Card>

      {/* Previous Submissions */}
      {myRequests.length > 0 && (
        <Card
          bordered={false}
          style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}
          bodyStyle={{ padding: 0 }}
          title={<Space><HistoryOutlined /><span>My Previous Submissions</span></Space>}
        >
          <Table
            columns={columns}
            dataSource={myRequests}
            rowKey="id"
            size="small"
            pagination={false}
            scroll={{ x: 600 }}
          />
        </Card>
      )}
    </div>
  );
}
