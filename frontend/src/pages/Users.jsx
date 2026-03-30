import React, { useEffect, useState } from 'react';
import api from '../api';

const ROLE_LABELS = { admin:'Admin', accounts_staff:'Accounts Staff', support_staff:'Support Staff', sales_rep:'Sales Rep' };
const ROLE_COLORS = { admin:'bg-purple-100 text-purple-700', accounts_staff:'bg-blue-100 text-blue-700', support_staff:'bg-brand-100 text-brand-700', sales_rep:'bg-orange-100 text-orange-700' };

export default function Users() {
  const [users, setUsers]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);

  const load = () => {
    api.get('/users').then(r => setUsers(r.data)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const toggleActive = async (id, is_active) => {
    await api.put(`/users/${id}`, { is_active: !is_active });
    load();
  };

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex justify-end">
        <button className="btn-primary" onClick={() => setShowModal(true)}>+ Add User</button>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>{['Name','Email','Role','Status','Joined','Action'].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
            : users.map(u => (
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{u.name}</td>
                <td className="px-4 py-3 text-gray-600">{u.email}</td>
                <td className="px-4 py-3"><span className={`badge ${ROLE_COLORS[u.role]}`}>{ROLE_LABELS[u.role]}</span></td>
                <td className="px-4 py-3">
                  <span className={`badge ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{u.is_active ? 'Active' : 'Inactive'}</span>
                </td>
                <td className="px-4 py-3 text-gray-400">{new Date(u.created_at).toLocaleDateString('en-IN')}</td>
                <td className="px-4 py-3">
                  <button onClick={() => toggleActive(u.id, u.is_active)}
                    className={`text-xs ${u.is_active ? 'text-red-500 hover:text-red-700' : 'text-green-600 hover:text-green-800'}`}>
                    {u.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && <AddUserModal onClose={() => { setShowModal(false); load(); }} />}
    </div>
  );
}

function AddUserModal({ onClose }) {
  const [form, setForm] = useState({ name:'', email:'', password:'', role:'support_staff' });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const submit = async e => {
    e.preventDefault(); setError(''); setSaving(true);
    try { await api.post('/users', form); onClose(); }
    catch (err) { setError(err.response?.data?.error || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-semibold text-gray-900">Add New User</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input className="input" required value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} />
          </div>
          <div>
            <label className="label">Email *</label>
            <input className="input" type="email" required value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} />
          </div>
          <div>
            <label className="label">Password * (min 8 chars)</label>
            <input className="input" type="password" required minLength={8} value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))} />
          </div>
          <div>
            <label className="label">Role *</label>
            <select className="input" value={form.role} onChange={e => setForm(f => ({...f, role: e.target.value}))}>
              <option value="accounts_staff">Accounts Staff</option>
              <option value="support_staff">Support Staff</option>
              <option value="sales_rep">Sales Rep</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? 'Creating…' : 'Create User'}</button>
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
