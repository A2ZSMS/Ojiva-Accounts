import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const STAGES = { not_started:'Not Started', documents_requested:'Docs Requested', documents_received:'Docs Received', details_loaded:'Details Loaded', testing:'Testing', migrated_active:'Migrated & Active' };
const STAGE_COLORS = { not_started:'bg-gray-100 text-gray-500', documents_requested:'bg-yellow-100 text-yellow-700', documents_received:'bg-blue-100 text-blue-700', details_loaded:'bg-purple-100 text-purple-700', testing:'bg-orange-100 text-orange-700', migrated_active:'bg-green-100 text-green-700' };
const SVC_TABS = ['ALL','SMS','RCS','WABA'];

export default function Migration() {
  const [records, setRecords]       = useState([]);
  const [vendors, setVendors]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [svcTab, setSvcTab]         = useState('ALL');
  const [stageFilter, setStage]     = useState('');
  const [selected, setSelected]     = useState(null);
  const [showAdd, setShowAdd]       = useState(false);

  const load = () => {
    const p = new URLSearchParams();
    if (svcTab !== 'ALL') p.set('service_type', svcTab);
    if (stageFilter)      p.set('stage', stageFilter);
    setLoading(true);
    Promise.all([api.get(`/migration?${p}`), api.get('/vendors')])
      .then(([m, v]) => { setRecords(m.data); setVendors(v.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [svcTab, stageFilter]);

  const updateStage = async (id, stage) => {
    await api.put(`/migration/${id}`, { stage });
    load();
  };

  const stats = SVC_TABS.filter(s => s !== 'ALL').map(svc => {
    const all = records.filter(r => r.service_type === svc || svcTab !== 'ALL');
    const done = all.filter(r => r.stage === 'migrated_active').length;
    return { svc, total: all.length, done };
  });

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="grid grid-cols-3 gap-4">
        {['SMS','RCS','WABA'].map(svc => {
          const all  = records.filter(r => r.service_type === svc);
          const done = all.filter(r => r.stage === 'migrated_active').length;
          const pct  = all.length ? Math.round((done / all.length) * 100) : 0;
          return (
            <div key={svc} className="card p-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">{svc} Migration</span>
                <span className="text-xs text-gray-400">{done}/{all.length}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2 mb-1">
                <div className="bg-brand-600 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
              <p className="text-xs text-gray-400">{pct}% complete</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-1">
          {SVC_TABS.map(t => (
            <button key={t} onClick={() => setSvcTab(t)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${svcTab === t ? 'bg-brand-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <select className="input w-44" value={stageFilter} onChange={e => setStage(e.target.value)}>
            <option value="">All Stages</option>
            {Object.entries(STAGES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <button className="btn-primary" onClick={() => setShowAdd(true)}>+ Add Migration</button>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>{['Customer','Service','Source Vendor','Stage','Days','Assigned To','Action'].map(h => (
              <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
            : records.length === 0 ? <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No migration records.</td></tr>
            : records.map(r => (
              <tr key={r.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link to={`/customers/${r.customer_id}`} className="text-brand-600 hover:underline font-medium">{r.company_name}</Link>
                  <p className="text-xs text-gray-400">{r.cust_id}</p>
                </td>
                <td className="px-4 py-3">
                  <span className="font-medium text-gray-800">{r.service_type}</span>
                </td>
                <td className="px-4 py-3 text-gray-600">{r.vendor_name || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${STAGE_COLORS[r.stage]}`}>{STAGES[r.stage]}</span>
                </td>
                <td className="px-4 py-3 text-gray-500">{r.days_since_start}d</td>
                <td className="px-4 py-3 text-gray-500">{r.assigned_to_name || '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => setSelected(r)} className="text-xs text-brand-600 hover:underline">Details</button>
                    {r.stage !== 'migrated_active' && (
                      <button onClick={() => updateStage(r.id, nextStage(r.stage))} className="text-xs text-green-600 hover:underline">
                        → Next
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && <MigrationDetailModal record={selected} onClose={() => { setSelected(null); load(); }} />}
      {showAdd   && <AddMigrationModal vendors={vendors} onClose={() => { setShowAdd(false); load(); }} />}
    </div>
  );
}

function nextStage(current) {
  const order = Object.keys(STAGES);
  const idx = order.indexOf(current);
  return idx < order.length - 1 ? order[idx + 1] : current;
}

function MigrationDetailModal({ record, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addingHeader, setAddingHeader] = useState(false);
  const [addingTemplate, setAddingTemplate] = useState(false);
  const [headerForm, setHeaderForm] = useState({ header_name:'', header_type:'Transactional', approval_status:'Pending' });
  const [tplForm, setTplForm] = useState({ template_name:'', template_type:'Transactional', template_content:'', template_id:'', status:'Pending', category:'Utility', language:'en' });

  useEffect(() => {
    api.get(`/migration/${record.id}`).then(r => setDetail(r.data)).finally(() => setLoading(false));
  }, [record.id]);

  const reload = () => api.get(`/migration/${record.id}`).then(r => setDetail(r.data));

  const saveHeader = async () => {
    await api.post(`/migration/${record.id}/headers`, headerForm);
    setAddingHeader(false);
    setHeaderForm({ header_name:'', header_type:'Transactional', approval_status:'Pending' });
    reload();
  };

  const saveTemplate = async () => {
    const endpoint = record.service_type === 'SMS' ? 'dlt-templates' : record.service_type === 'RCS' ? 'rcs-templates' : 'waba-templates';
    await api.post(`/migration/${record.id}/${endpoint}`, tplForm);
    setAddingTemplate(false);
    reload();
  };

  const toggleLoaded = async (type, id, current) => {
    const endpoint = type === 'header' ? `/migration/headers/${id}` : `/migration/${type}-templates/${id}`;
    await api.put(endpoint, { loaded_in_new_panel: !current });
    reload();
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <div>
            <h3 className="font-semibold text-gray-900">{record.company_name} — {record.service_type} Migration</h3>
            <p className="text-sm text-gray-500 mt-0.5">Source: {record.vendor_name || 'Unknown'} · Stage: {STAGES[record.stage]}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        {loading ? <div className="p-8 text-center text-gray-400">Loading…</div> : (
          <div className="p-6 space-y-6">
            {/* SMS specific: DLT info */}
            {record.service_type === 'SMS' && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">DLT Details</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span className="text-gray-500">PE ID:</span>
                  <span className="font-mono">{detail?.dlt_pe_id || '—'}</span>
                  <span className="text-gray-500">DLT Platform:</span>
                  <span>{detail?.dlt_platform || '—'}</span>
                </div>
              </div>
            )}
            {/* WABA specific */}
            {record.service_type === 'WABA' && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">WABA Details</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span className="text-gray-500">WABA ID:</span><span className="font-mono">{detail?.waba_id || '—'}</span>
                  <span className="text-gray-500">Phone:</span><span>{detail?.waba_phone || '—'}</span>
                  <span className="text-gray-500">Meta BM ID:</span><span className="font-mono">{detail?.meta_business_id || '—'}</span>
                  <span className="text-gray-500">Display Name:</span><span>{detail?.waba_display_name || '—'}</span>
                  <span className="text-gray-500">Quality:</span>
                  <span className={`font-medium ${detail?.waba_quality_rating === 'Green' ? 'text-green-600' : detail?.waba_quality_rating === 'Yellow' ? 'text-yellow-600' : 'text-red-600'}`}>{detail?.waba_quality_rating || '—'}</span>
                </div>
              </div>
            )}
            {/* RCS specific */}
            {record.service_type === 'RCS' && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">RCS Details</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span className="text-gray-500">Agent ID:</span><span className="font-mono">{detail?.rcs_agent_id || '—'}</span>
                  <span className="text-gray-500">Brand Name:</span><span>{detail?.rcs_brand_name || '—'}</span>
                  <span className="text-gray-500">Operator:</span><span>{detail?.rcs_operator || '—'}</span>
                </div>
              </div>
            )}

            {/* Headers (SMS only) */}
            {record.service_type === 'SMS' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-gray-700">DLT Headers / Sender IDs</p>
                  <button onClick={() => setAddingHeader(!addingHeader)} className="text-xs text-brand-600 hover:underline">+ Add</button>
                </div>
                {addingHeader && (
                  <div className="bg-gray-50 rounded-lg p-3 mb-2 space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <input className="input text-xs" placeholder="Header (e.g. OJVAI)" value={headerForm.header_name} onChange={e => setHeaderForm(f => ({...f, header_name: e.target.value}))} />
                      <select className="input text-xs" value={headerForm.header_type} onChange={e => setHeaderForm(f => ({...f, header_type: e.target.value}))}>
                        {['Transactional','Promotional','Service'].map(t => <option key={t}>{t}</option>)}
                      </select>
                      <select className="input text-xs" value={headerForm.approval_status} onChange={e => setHeaderForm(f => ({...f, approval_status: e.target.value}))}>
                        {['Pending','Approved','Rejected'].map(s => <option key={s}>{s}</option>)}
                      </select>
                    </div>
                    <button onClick={saveHeader} className="btn-primary text-xs py-1.5">Save Header</button>
                  </div>
                )}
                <div className="space-y-1">
                  {(detail?.headers || []).map(h => (
                    <div key={h.id} className="flex items-center justify-between text-xs bg-gray-50 rounded px-3 py-2">
                      <span className="font-mono font-medium">{h.header_name}</span>
                      <span className="text-gray-500">{h.header_type}</span>
                      <span className={h.approval_status === 'Approved' ? 'text-green-600' : 'text-yellow-600'}>{h.approval_status}</span>
                      <button onClick={() => toggleLoaded('header', h.id, h.loaded_in_new_panel)} className={`${h.loaded_in_new_panel ? 'text-green-600' : 'text-gray-400'}`}>
                        {h.loaded_in_new_panel ? '✓ Loaded' : '○ Not loaded'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Templates */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-gray-700">Templates</p>
                <button onClick={() => setAddingTemplate(!addingTemplate)} className="text-xs text-brand-600 hover:underline">+ Add</button>
              </div>
              {addingTemplate && (
                <div className="bg-gray-50 rounded-lg p-3 mb-2 space-y-2">
                  <input className="input text-xs" placeholder="Template name" value={tplForm.template_name} onChange={e => setTplForm(f => ({...f, template_name: e.target.value}))} />
                  {record.service_type === 'SMS' && (
                    <select className="input text-xs" value={tplForm.template_type} onChange={e => setTplForm(f => ({...f, template_type: e.target.value}))}>
                      {['Transactional','Promotional','Service'].map(t => <option key={t}>{t}</option>)}
                    </select>
                  )}
                  {record.service_type === 'WABA' && (
                    <select className="input text-xs" value={tplForm.category} onChange={e => setTplForm(f => ({...f, category: e.target.value}))}>
                      {['Utility','Marketing','Authentication'].map(t => <option key={t}>{t}</option>)}
                    </select>
                  )}
                  <textarea className="input text-xs" rows={2} placeholder="Template content" value={tplForm.template_content} onChange={e => setTplForm(f => ({...f, template_content: e.target.value}))} />
                  <input className="input text-xs font-mono" placeholder="Template ID / Hash Key" value={tplForm.template_id} onChange={e => setTplForm(f => ({...f, template_id: e.target.value}))} />
                  <button onClick={saveTemplate} className="btn-primary text-xs py-1.5">Save Template</button>
                </div>
              )}
              <div className="space-y-1">
                {(detail?.templates || []).map(t => (
                  <div key={t.id} className="bg-gray-50 rounded px-3 py-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{t.template_name || 'Unnamed'}</span>
                      <span className={t.status === 'Approved' ? 'text-green-600' : 'text-yellow-600'}>{t.status}</span>
                    </div>
                    {t.template_id && <p className="font-mono text-gray-500 mt-0.5">ID: {t.template_id}</p>}
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-gray-400">{t.template_content?.substring(0, 60)}{t.template_content?.length > 60 ? '…' : ''}</span>
                      <button onClick={() => toggleLoaded('dlt', t.id, t.loaded_in_new_panel)} className={`ml-2 ${t.loaded_in_new_panel ? 'text-green-600' : 'text-gray-400'}`}>
                        {t.loaded_in_new_panel ? '✓ Loaded' : '○ Not loaded'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AddMigrationModal({ vendors, onClose }) {
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState({ customer_id:'', service_type:'SMS', source_vendor_id:'', notes:'' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.get('/customers').then(r => setCustomers(r.data)); }, []);

  const submit = async e => {
    e.preventDefault(); setSaving(true);
    try { await api.post('/migration', form); onClose(); }
    catch (err) { alert(err.response?.data?.error || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-semibold text-gray-900">Add Migration Record</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <div>
            <label className="label">Customer *</label>
            <select className="input" required value={form.customer_id} onChange={e => setForm(f => ({...f, customer_id: e.target.value}))}>
              <option value="">— Select customer —</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.company_name} ({c.customer_id})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Service Type *</label>
            <select className="input" value={form.service_type} onChange={e => setForm(f => ({...f, service_type: e.target.value}))}>
              {['SMS','RCS','WABA'].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Source Vendor (migrating FROM)</label>
            <select className="input" value={form.source_vendor_id} onChange={e => setForm(f => ({...f, source_vendor_id: e.target.value}))}>
              <option value="">— Select vendor —</option>
              {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input" rows={2} value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? 'Saving…' : 'Create'}</button>
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
