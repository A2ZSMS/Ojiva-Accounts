import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';

const STATUS_BADGE = {
  active:     'bg-green-100 text-green-700',
  onboarding: 'bg-yellow-100 text-yellow-700',
  inactive:   'bg-gray-100 text-gray-500',
  suspended:  'bg-red-100 text-red-700',
};

const SERVICE_COLORS = { SMS:'bg-teal-100 text-teal-700', RCS:'bg-indigo-100 text-indigo-700', WABA:'bg-amber-100 text-amber-700', Voice:'bg-blue-100 text-blue-700', Chatbot:'bg-purple-100 text-purple-700', AI_Agent:'bg-pink-100 text-pink-700' };

export default function Customers() {
  const { can } = useAuth();
  const [searchParams] = useSearchParams();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [statusFilter, setStatus] = useState(searchParams.get('status') || '');
  const [serviceFilter, setService] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [salesReps, setSalesReps] = useState([]);

  const load = () => {
    const params = new URLSearchParams();
    if (statusFilter)  params.set('status', statusFilter);
    if (serviceFilter) params.set('service', serviceFilter);
    if (search)        params.set('search', search);
    setLoading(true);
    api.get(`/customers?${params}`).then(r => setCustomers(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [statusFilter, serviceFilter, search]);
  useEffect(() => {
    if (can('admin')) api.get('/users').then(r => setSalesReps(r.data.filter(u => u.role === 'sales_rep')));
  }, []);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          <input className="input w-56" placeholder="Search company / ID…" value={search} onChange={e => setSearch(e.target.value)} />
          <select className="input w-36" value={statusFilter} onChange={e => setStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="onboarding">Onboarding</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
          <select className="input w-36" value={serviceFilter} onChange={e => setService(e.target.value)}>
            <option value="">All Services</option>
            {['SMS','RCS','WABA','Voice','Chatbot','AI_Agent'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        {can('admin','accounts_staff') && (
          <button className="btn-primary" onClick={() => setShowModal(true)}>+ Add Customer</button>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['Customer ID','Company','Services','Balance','Status','Sales Rep','Created'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
              ) : customers.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No customers found.</td></tr>
              ) : customers.map(c => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-brand-700">{c.customer_id}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{c.company_name}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(c.services || []).map(s => (
                        <span key={s} className={`badge ${SERVICE_COLORS[s] || 'bg-gray-100 text-gray-600'}`}>{s}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`font-medium ${parseFloat(c.current_balance) < parseFloat(c.balance_threshold) ? 'text-red-600' : 'text-gray-900'}`}>
                      ₹{Number(c.current_balance || 0).toLocaleString('en-IN')}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${STATUS_BADGE[c.status] || 'bg-gray-100 text-gray-600'}`}>{c.status}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{c.sales_rep_name || '—'}</td>
                  <td className="px-4 py-3 text-gray-400">{new Date(c.created_at).toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-3">
                    <Link to={`/customers/${c.id}`} className="text-brand-600 hover:underline text-xs font-medium">View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && <AddCustomerModal onClose={() => { setShowModal(false); load(); }} salesReps={salesReps} />}
    </div>
  );
}

function AddCustomerModal({ onClose, salesReps }) {
  const [form, setForm] = useState({ company_name:'', contact_person:'', email:'', mobile:'', billing_type:'prepaid', assigned_sales_rep:'', balance_threshold:500, notes:'', services:[] });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');
  const services = ['SMS','RCS','WABA','Voice','Chatbot','AI_Agent'];

  const toggleService = s => setForm(f => ({
    ...f, services: f.services.includes(s) ? f.services.filter(x => x !== s) : [...f.services, s]
  }));

  const submit = async e => {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      await api.post('/customers', form);
      onClose();
    } catch (err) { setError(err.response?.data?.error || 'Failed to save'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">Add New Customer</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Company Name *</label>
              <input className="input" required value={form.company_name} onChange={e => setForm(f => ({...f, company_name: e.target.value}))} />
            </div>
            <div>
              <label className="label">Contact Person</label>
              <input className="input" value={form.contact_person} onChange={e => setForm(f => ({...f, contact_person: e.target.value}))} />
            </div>
            <div>
              <label className="label">Mobile</label>
              <input className="input" value={form.mobile} onChange={e => setForm(f => ({...f, mobile: e.target.value}))} />
            </div>
            <div className="col-span-2">
              <label className="label">Email</label>
              <input className="input" type="email" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} />
            </div>
            <div>
              <label className="label">Billing Type</label>
              <select className="input" value={form.billing_type} onChange={e => setForm(f => ({...f, billing_type: e.target.value}))}>
                <option value="prepaid">Prepaid</option>
                <option value="postpaid">Postpaid</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
            <div>
              <label className="label">Balance Alert Threshold (₹)</label>
              <input className="input" type="number" value={form.balance_threshold} onChange={e => setForm(f => ({...f, balance_threshold: e.target.value}))} />
            </div>
            {salesReps.length > 0 && (
              <div className="col-span-2">
                <label className="label">Assigned Sales Rep</label>
                <select className="input" value={form.assigned_sales_rep} onChange={e => setForm(f => ({...f, assigned_sales_rep: e.target.value}))}>
                  <option value="">— Unassigned —</option>
                  {salesReps.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
            )}
            <div className="col-span-2">
              <label className="label">Services</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {services.map(s => (
                  <button key={s} type="button" onClick={() => toggleService(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${form.services.includes(s) ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-gray-600 border-gray-200 hover:border-brand-300'}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-span-2">
              <label className="label">Notes</label>
              <textarea className="input" rows={2} value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} />
            </div>
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? 'Saving…' : 'Add Customer'}</button>
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
