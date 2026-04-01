import React, { useState } from 'react';
import {
  Modal, Form, Input, Select, Space, Typography,
} from 'antd';
import { DollarCircleOutlined } from '@ant-design/icons';
import api from '../../api';

const { Text } = Typography;

export default function AddPaymentModal({ customerId, open, onClose }) {
  const [form]    = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const submit = async values => {
    setError(''); setSaving(true);
    try {
      await api.post('/financial/transactions', { ...values, customer_id: customerId, amount: parseFloat(values.amount) });
      form.resetFields(); onClose();
    } catch (err) { setError(err.response?.data?.error || 'Failed to save transaction'); }
    finally { setSaving(false); }
  };

  return (
    <Modal
      title={<Space><DollarCircleOutlined style={{ color:'#0d9488' }} />Add Transaction</Space>}
      open={open} onCancel={onClose} onOk={() => form.submit()}
      okText="Save Transaction" confirmLoading={saving}
      okButtonProps={{ style:{ background:'#0d9488', borderColor:'#0d9488' } }}
      width={500} destroyOnClose
    >
      <Form form={form} onFinish={submit} layout="vertical" style={{ marginTop:16 }}
        initialValues={{ type:'top_up', payment_mode:'bank_transfer' }}>
        <Form.Item name="type" label="Transaction Type" rules={[{ required:true }]}>
          <Select options={[
            { value:'top_up', label:'Top Up' },
            { value:'invoice_payment', label:'Invoice Payment' },
            { value:'partial_payment', label:'Partial Payment' },
            { value:'deduction', label:'Deduction' },
            { value:'adjustment', label:'Adjustment' },
            { value:'refund', label:'Refund' },
          ]} />
        </Form.Item>
        <Form.Item name="amount" label="Amount (₹)" rules={[{ required:true }]}>
          <Input type="number" step="0.01" placeholder="0.00" prefix="₹" />
        </Form.Item>
        <Form.Item name="payment_mode" label="Payment Mode">
          <Select options={['bank_transfer','upi','neft','rtgs','cheque','cash','other'].map(m=>({ value:m, label:m.replace(/_/g,' ').toUpperCase() }))} />
        </Form.Item>
        <Form.Item name="reference_number" label="Reference Number">
          <Input placeholder="UTR / Cheque number" />
        </Form.Item>
        <Form.Item name="notes" label="Notes">
          <Input.TextArea rows={2} placeholder="Optional notes…" />
        </Form.Item>
        {error && <Text type="danger" style={{ fontSize:12 }}>{error}</Text>}
      </Form>
    </Modal>
  );
}
