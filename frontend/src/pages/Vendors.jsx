import React, { useEffect, useState } from 'react';
import api from '../api';

const ALL_SERVICES = ['SMS','RCS','WABA','Voice','Chatbot','AI_Agent'];
const SVC_COLORS   = { SMS:'bg-teal-100 text-teal-700', RCS:'bg-indigo-100 text-indigo-700', WABA:'bg-amber-100 text-amber-700', Voice:'bg-blue-100 text-blue-700', Chatbot:'bg-purple-100 text-purple-700', AI_Agent:'bg-pink-100 text-pink-700' };

export default function Vendors() {
  const [vendors, setVendors]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);

  const load = () => { api.get('/vendors').then(r => setVendors(r.data)).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const toggleActive = async (id, is_active) => {
    await api.put(`/vendors/${id}`, { is_active: !is_active });
    load();
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex justify-end">
        <button className="btn-primary" onClick={() => setShowModal(true)}>+ Add Vendor</button>
      </div>

      <div className="space-y-3">
        {loading ? <p className="text-gray-400 text-center py-8">Loading…</p>
        : vendors.map(v => (
          <div key={v.id} className="card p-5 flex items-center justify-between">
            <div>
              <p className="font-semibold text-gray-900">{v.name}</p>
              <div className="flex flex-wrap gap-1 mt-2">
                {(v.services || []).map(s => <span key={s} className={`badge ${SVC_COLORS[s] || 'bg-gray-100 text-gray-600'}`}>{s}</span>)}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`badge ${v.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{v.is_active ? 'Active' : 'Inactive'}</span>
              <button onClick={() => toggleActive(v.id, v.is_active)} className={`text-xs ${v.is_active ? 'text-red-500' : 'text-green-600'}`}>
                {v.is_active ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {showModal && <AddVendorModal onClose={() => { setShowModal(false); load(); }} />}
    </div>
  );
}

function AddVendorModal({ onClose }) {
  const [form, setForm] = useState({ name:'', services:[] });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const toggleService = s => setForm(f => ({
    ...f,
    services: f.services.includes(s) ? f.services.filter(x => x !== s) : [...f.services, s]
  }));

  const submit = async e => {
    e.preventDefault(); setError(''); setSaving(true);
    try { await api.post('/vendors', form); onClose(); }
    catch (err) { setError(err.response?.data?.error || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-semibold text-gray-900">Add Vendor</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <div>
            <label className="label">Vendor Name *</label>
            <input className="input" required value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} placeholder="e.g. Pinnacle" />
          </div>
          <div>
            <label className="label">Services Supported</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {ALL_SERVICES.map(s => (
                <button key={s} type="button" onClick={() => toggleService(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${form.services.includes(s) ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-gray-600 border-gray-200 hover:border-brand-300'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? 'Saving…' : 'Add Vendor'}</button>
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
