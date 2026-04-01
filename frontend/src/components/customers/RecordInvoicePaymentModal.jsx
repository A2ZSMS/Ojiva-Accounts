import React, { useEffect, useState } from 'react';
import {
  Modal, Form, InputNumber, Space, Typography, Divider, message,
} from 'antd';
import { DollarCircleOutlined } from '@ant-design/icons';
import api from '../../api';

const { Text } = Typography;

export default function RecordInvoicePaymentModal({ invoice, open, onClose }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const pendingAmount = invoice ? Number(invoice.amount) - Number(invoice.paid_amount) : 0;

  useEffect(() => {
    if (open && invoice) form.setFieldsValue({ paid_amount: pendingAmount });
  }, [open, invoice]);

  const submit = async values => {
    setError(''); setSaving(true);
    try {
      const newPaid = Number(invoice.paid_amount) + Number(values.paid_amount);
      const status  = newPaid >= Number(invoice.amount) ? 'paid' : 'partial';
      await api.put(`/financial/invoices/${invoice.id}`, { paid_amount:newPaid, status });
      message.success('Payment recorded');
      form.resetFields(); onClose();
    } catch (err) { setError(err.response?.data?.error || 'Failed to record payment'); }
    finally { setSaving(false); }
  };

  return (
    <Modal
      title={<Space><DollarCircleOutlined style={{ color:'#0d9488' }} />Record Invoice Payment</Space>}
      open={open} onCancel={onClose} onOk={() => form.submit()}
      okText="Record Payment" confirmLoading={saving}
      okButtonProps={{ style:{ background:'#0d9488', borderColor:'#0d9488' } }}
      width={420} destroyOnClose
    >
      {invoice && (
        <div style={{ margin:'12px 0 16px', padding:'12px 16px', background:'#f9fafb', borderRadius:8, border:'1px solid #e5e7eb' }}>
          {[
            ['Invoice', <Text style={{ fontFamily:'monospace', color:'#0d9488', fontSize:12 }}>{invoice.invoice_number}</Text>],
            ['Total Amount', `₹${Number(invoice.amount).toLocaleString('en-IN')}`],
            ['Already Paid', <Text style={{ color:'#10b981' }}>₹{Number(invoice.paid_amount).toLocaleString('en-IN')}</Text>],
          ].map(([label, value]) => (
            <div key={label} style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
              <Text type="secondary" style={{ fontSize:12 }}>{label}</Text>
              <Text style={{ fontSize:12 }}>{value}</Text>
            </div>
          ))}
          <Divider style={{ margin:'8px 0' }} />
          <div style={{ display:'flex', justifyContent:'space-between' }}>
            <Text strong style={{ fontSize:12 }}>Pending</Text>
            <Text strong style={{ color:'#ef4444', fontSize:13 }}>₹{pendingAmount.toLocaleString('en-IN')}</Text>
          </div>
        </div>
      )}
      <Form form={form} onFinish={submit} layout="vertical">
        <Form.Item
          name="paid_amount"
          label="Payment Amount (₹)"
          rules={[
            { required:true },
            {
              validator:(_, value) => {
                if (value && Number(value) > pendingAmount) return Promise.reject(`Cannot exceed ₹${pendingAmount.toLocaleString('en-IN')}`);
                if (value && Number(value) <= 0) return Promise.reject('Must be greater than 0');
                return Promise.resolve();
              },
            },
          ]}
        >
          <InputNumber min={0.01} max={pendingAmount} step={0.01} prefix="₹" style={{ width:'100%' }} placeholder="0.00" />
        </Form.Item>
        {error && <Text type="danger" style={{ fontSize:12 }}>{error}</Text>}
      </Form>
    </Modal>
  );
}
