import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, Select } from 'antd';
import api from '../../api';

export default function AddMigrationModal({ vendors, onClose }) {
  const [form] = Form.useForm();
  const [customers, setCustomers] = useState([]);
  const [saving, setSaving] = useState(false);
  useEffect(() => { api.get('/customers').then(r => setCustomers(r.data)); }, []);

  const submit = async values => {
    setSaving(true);
    try { await api.post('/migration', values); onClose(); }
    catch (err) { Modal.error({ title: 'Error', content: err.response?.data?.error || 'Failed' }); }
    finally { setSaving(false); }
  };

  return (
    <Modal open title="Add Migration Record" onCancel={onClose} onOk={() => form.submit()}
      okText="Create" confirmLoading={saving} width={480}>
      <Form form={form} layout="vertical" onFinish={submit} initialValues={{ service_type:'SMS' }}>
        <Form.Item name="customer_id" label="Customer" rules={[{required:true}]}>
          <Select showSearch placeholder="Select customer" filterOption={(i,o) => o.label.toLowerCase().includes(i.toLowerCase())}
            options={customers.map(c => ({ value:c.id, label:`${c.company_name} (${c.customer_id})` }))} />
        </Form.Item>
        <Form.Item name="service_type" label="Service Type" rules={[{required:true}]}>
          <Select options={['SMS','RCS','WABA'].map(s=>({value:s,label:s}))} />
        </Form.Item>
        <Form.Item name="source_vendor_id" label="Source Vendor (migrating FROM)">
          <Select allowClear placeholder="— Select vendor —" options={vendors.map(v=>({value:v.id,label:v.name}))} />
        </Form.Item>
        <Form.Item name="notes" label="Notes">
          <Input.TextArea rows={2} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
