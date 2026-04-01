import React, { useEffect, useState, useCallback } from 'react';
import {
  Modal, Button, Input, Select, Space, Tag, Typography, Row, Col,
} from 'antd';
import api from '../../api';
import { STAGES, STAGE_COLOR } from './constants';

const { Text } = Typography;

export default function MigrationDetailModal({ record, onClose }) {
  const [detail, setDetail]           = useState(null);
  const [loading, setLoading]         = useState(true);
  const [addingHeader, setAddingH]    = useState(false);
  const [addingTemplate, setAddingT]  = useState(false);
  const [headerForm, setHeaderForm]   = useState({ header_name:'', header_type:'Transactional', approval_status:'Pending' });
  const [tplForm, setTplForm]         = useState({ template_name:'', template_type:'Transactional', template_content:'', template_id:'', status:'Pending', category:'Utility', language:'en' });

  const reload = useCallback(() => {
    api.get(`/migration/${record.id}`).then(r => { setDetail(r.data); setLoading(false); });
  }, [record.id]);
  useEffect(() => { reload(); }, [reload]);

  const saveHeader = async () => { await api.post(`/migration/${record.id}/headers`, headerForm); setAddingH(false); reload(); };
  const saveTemplate = async () => {
    const ep = record.service_type === 'SMS' ? 'dlt-templates' : record.service_type === 'RCS' ? 'rcs-templates' : 'waba-templates';
    await api.post(`/migration/${record.id}/${ep}`, tplForm); setAddingT(false); reload();
  };
  const toggleLoaded = async (type, id, current) => {
    const ep = type === 'header' ? `/migration/headers/${id}` : `/migration/${type}-templates/${id}`;
    await api.put(ep, { loaded_in_new_panel: !current }); reload();
  };

  return (
    <Modal
      open
      title={`${record.company_name} — ${record.service_type} Migration`}
      onCancel={onClose}
      footer={<Button onClick={onClose}>Close</Button>}
      width={640}
    >
      {loading ? <div style={{ textAlign:'center', padding: 32 }}>Loading…</div> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxHeight: 500, overflowY: 'auto' }}>
          <Tag color={STAGE_COLOR[record.stage]}>{STAGES[record.stage]}</Tag>
          {record.service_type === 'SMS' && (
            <div><Text strong>DLT Details</Text>
              <Row gutter={8} style={{ marginTop: 8 }}>
                <Col span={6}><Text type="secondary">PE ID:</Text></Col><Col span={18}><Text code>{detail?.dlt_pe_id || '—'}</Text></Col>
                <Col span={6}><Text type="secondary">Platform:</Text></Col><Col span={18}><Text>{detail?.dlt_platform || '—'}</Text></Col>
              </Row>
            </div>
          )}
          {record.service_type === 'WABA' && (
            <div><Text strong>WABA Details</Text>
              <Row gutter={8} style={{ marginTop: 8 }}>
                <Col span={8}><Text type="secondary">WABA ID:</Text></Col><Col span={16}><Text code>{detail?.waba_id||'—'}</Text></Col>
                <Col span={8}><Text type="secondary">Phone:</Text></Col><Col span={16}><Text>{detail?.waba_phone||'—'}</Text></Col>
                <Col span={8}><Text type="secondary">Display Name:</Text></Col><Col span={16}><Text>{detail?.waba_display_name||'—'}</Text></Col>
              </Row>
            </div>
          )}

          {record.service_type === 'SMS' && (
            <div>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom: 8 }}>
                <Text strong>DLT Headers</Text>
                <Button size="small" type="link" onClick={() => setAddingH(!addingHeader)}>+ Add</Button>
              </div>
              {addingHeader && (
                <div style={{ background:'#f9fafb', padding: 12, borderRadius: 8, marginBottom: 8 }}>
                  <Space wrap>
                    <Input placeholder="Header name" value={headerForm.header_name} onChange={e => setHeaderForm(f=>({...f,header_name:e.target.value}))} style={{ width: 140 }} />
                    <Select value={headerForm.header_type} onChange={v=>setHeaderForm(f=>({...f,header_type:v}))} style={{ width: 140 }}
                      options={['Transactional','Promotional','Service'].map(t=>({value:t,label:t}))} />
                    <Select value={headerForm.approval_status} onChange={v=>setHeaderForm(f=>({...f,approval_status:v}))} style={{ width: 110 }}
                      options={['Pending','Approved','Rejected'].map(s=>({value:s,label:s}))} />
                    <Button size="small" type="primary" onClick={saveHeader}>Save</Button>
                  </Space>
                </div>
              )}
              {(detail?.headers||[]).map(h => (
                <div key={h.id} style={{ display:'flex', gap:12, alignItems:'center', padding:'6px 12px', background:'#f9fafb', borderRadius:6, marginBottom:4 }}>
                  <Text code style={{fontSize:11}}>{h.header_name}</Text>
                  <Tag style={{fontSize:10}}>{h.header_type}</Tag>
                  <Tag color={h.approval_status==='Approved'?'success':'warning'}>{h.approval_status}</Tag>
                  <Button size="small" type="link" onClick={()=>toggleLoaded('header',h.id,h.loaded_in_new_panel)}
                    style={{marginLeft:'auto',color:h.loaded_in_new_panel?'#10b981':'#9ca3af',fontSize:11}}>
                    {h.loaded_in_new_panel?'✓ Loaded':'○ Not loaded'}
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom: 8 }}>
              <Text strong>Templates</Text>
              <Button size="small" type="link" onClick={() => setAddingT(!addingTemplate)}>+ Add</Button>
            </div>
            {addingTemplate && (
              <div style={{ background:'#f9fafb', padding: 12, borderRadius: 8, marginBottom: 8 }}>
                <Space direction="vertical" style={{ width: '100%' }}>
                  <Input placeholder="Template name" value={tplForm.template_name} onChange={e=>setTplForm(f=>({...f,template_name:e.target.value}))} />
                  <Input.TextArea rows={2} placeholder="Template content" value={tplForm.template_content} onChange={e=>setTplForm(f=>({...f,template_content:e.target.value}))} />
                  <Input placeholder="Template ID / Hash Key" value={tplForm.template_id} onChange={e=>setTplForm(f=>({...f,template_id:e.target.value}))} />
                  <Button size="small" type="primary" onClick={saveTemplate}>Save Template</Button>
                </Space>
              </div>
            )}
            {(detail?.templates||[]).map(t => (
              <div key={t.id} style={{ padding:'8px 12px', background:'#f9fafb', borderRadius:6, marginBottom:4 }}>
                <div style={{ display:'flex', justifyContent:'space-between' }}>
                  <Text strong style={{fontSize:12}}>{t.template_name||'Unnamed'}</Text>
                  <Tag color={t.status==='Approved'?'success':'warning'}>{t.status}</Tag>
                </div>
                {t.template_id && <Text code style={{fontSize:10}}>{t.template_id}</Text>}
                <div style={{ display:'flex', justifyContent:'space-between', marginTop:4 }}>
                  <Text type="secondary" style={{fontSize:11}}>{t.template_content?.substring(0,60)}{t.template_content?.length>60?'…':''}</Text>
                  <Button size="small" type="link" onClick={()=>toggleLoaded('dlt',t.id,t.loaded_in_new_panel)}
                    style={{color:t.loaded_in_new_panel?'#10b981':'#9ca3af',fontSize:11}}>
                    {t.loaded_in_new_panel?'✓ Loaded':'○ Not loaded'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
