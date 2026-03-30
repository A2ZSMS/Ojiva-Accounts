import React, { useEffect, useState } from 'react';
import api from '../api';

const SERVICES = ['SMS','RCS','WABA','Voice','Chatbot','AI_Agent'];

export default function SalesForm() {
  const [form, setForm] = useState({ company_name:'', contact_person:'', mobile:'', email:'', services_interested:[], estimated_volume:'', notes:'' });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess]       = useState(false);
  const [error, setError]           = useState('');
  const [myRequests, setMyRequests] = useState([]);

  useEffect(() => {
    api.get('/onboarding-requests').then(r => setMyRequests(r.data));
  }, [success]);

  const toggleService = s => setForm(f => ({
    ...f,
    services_interested: f.services_interested.includes(s)
      ? f.services_interested.filter(x => x !== s)
      : [...f.services_interested, s]
  }));

  const submit = async e => {
    e.preventDefault(); setError(''); setSubmitting(true);
    try {
      await api.post('/onboarding-requests', form);
      setSuccess(true);
      setForm({ company_name:'', contact_person:'', mobile:'', email:'', services_interested:[], estimated_volume:'', notes:'' });
      setTimeout(() => setSuccess(false), 4000);
    } catch (err) { setError(err.response?.data?.error || 'Failed to submit'); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="max-w-2xl space-y-6">
      {/* Form */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-1">Submit New Customer Interest</h3>
        <p className="text-sm text-gray-500 mb-5">Fill in the details of a prospect who has shown interest. The support team will be notified immediately.</p>

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4 text-green-700 text-sm font-medium">
            ✓ Request submitted successfully! The support team has been notified.
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Company Name *</label>
            <input className="input" required value={form.company_name} onChange={e => setForm(f => ({...f, company_name: e.target.value}))} placeholder="ABC Technologies Pvt Ltd" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Contact Person</label>
              <input className="input" value={form.contact_person} onChange={e => setForm(f => ({...f, contact_person: e.target.value}))} placeholder="Name" />
            </div>
            <div>
              <label className="label">Mobile</label>
              <input className="input" value={form.mobile} onChange={e => setForm(f => ({...f, mobile: e.target.value}))} placeholder="+91 9XXXXXXXXX" />
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} />
          </div>
          <div>
            <label className="label">Services Interested In</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {SERVICES.map(s => (
                <button key={s} type="button" onClick={() => toggleService(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${form.services_interested.includes(s) ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-gray-600 border-gray-200 hover:border-brand-300'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Estimated Monthly Volume / Budget</label>
            <input className="input" value={form.estimated_volume} onChange={e => setForm(f => ({...f, estimated_volume: e.target.value}))} placeholder="e.g. 1 lakh SMS/month, budget ₹20,000" />
          </div>
          <div>
            <label className="label">Notes / Additional Context</label>
            <textarea className="input" rows={3} value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} placeholder="Any specific requirements, timeline, or context…" />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit Request'}
          </button>
        </form>
      </div>

      {/* My previous requests */}
      {myRequests.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h4 className="font-semibold text-sm text-gray-700">My Previous Submissions</h4>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Company','Services','Submitted','Status'].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {myRequests.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{r.company_name}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(r.services_interested || []).map(s => <span key={s} className="badge bg-brand-100 text-brand-700">{s}</span>)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{new Date(r.created_at).toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${r.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : r.status === 'processing' ? 'bg-blue-100 text-blue-700' : r.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
