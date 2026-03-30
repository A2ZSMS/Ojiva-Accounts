import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const STAGES = ['documents_requested','documents_received','submitted','approved','account_created','trained','active'];
const STAGE_LABELS = { documents_requested:'Docs Requested', documents_received:'Docs Received', submitted:'Submitted', approved:'Approved', account_created:'Account Created', trained:'Trained', active:'Active' };
const STAGE_COLORS = { documents_requested:'bg-gray-100 text-gray-600', documents_received:'bg-blue-100 text-blue-700', submitted:'bg-yellow-100 text-yellow-700', approved:'bg-purple-100 text-purple-700', account_created:'bg-brand-100 text-brand-700', trained:'bg-orange-100 text-orange-700', active:'bg-green-100 text-green-700' };

export default function Onboarding() {
  const [records, setRecords]         = useState([]);
  const [requests, setRequests]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [stageFilter, setStageFilter] = useState('');
  const [svcFilter, setSvcFilter]     = useState('');
  const [tab, setTab]                 = useState('tracker');

  const load = () => {
    const p = new URLSearchParams();
    if (stageFilter) p.set('stage', stageFilter);
    if (svcFilter)   p.set('service_type', svcFilter);
    setLoading(true);
    Promise.all([
      api.get(`/onboarding?${p}`),
      api.get('/onboarding-requests'),
    ]).then(([ob, req]) => { setRecords(ob.data); setRequests(req.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [stageFilter, svcFilter]);

  const updateStage = async (id, stage) => {
    await api.put(`/onboarding/${id}`, { stage });
    load();
  };

  const pendingRequests = requests.filter(r => r.status === 'pending');

  return (
    <div className="space-y-4">
      {/* Tab bar */}
      <div className="flex gap-1 border-b border-gray-200">
        {[['tracker','Onboarding Tracker'], ['requests',`New Requests ${pendingRequests.length > 0 ? `(${pendingRequests.length})` : ''}`]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab === key ? 'border-brand-600 text-brand-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'tracker' && (
        <>
          <div className="flex gap-2 flex-wrap">
            <select className="input w-44" value={stageFilter} onChange={e => setStageFilter(e.target.value)}>
              <option value="">All Stages</option>
              {STAGES.filter(s => s !== 'active').map(s => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
            </select>
            <select className="input w-36" value={svcFilter} onChange={e => setSvcFilter(e.target.value)}>
              <option value="">All Services</option>
              {['SMS','RCS','WABA','Voice','Chatbot','AI_Agent'].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>{['Customer','Service','Stage','Days','Assigned To','Progress','Action'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
                : records.length === 0 ? <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No onboarding records.</td></tr>
                : records.map(r => {
                  const stageIdx  = STAGES.indexOf(r.stage);
                  const progress  = Math.round(((stageIdx + 1) / STAGES.length) * 100);
                  const stuck     = r.days_in_stage > 7 && r.stage !== 'active';
                  return (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <Link to={`/customers/${r.customer_id}`} className="text-brand-600 hover:underline font-medium">{r.company_name}</Link>
                        <p className="text-xs text-gray-400">{r.cust_id}</p>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-700">{r.service_type}</td>
                      <td className="px-4 py-3">
                        <span className={`badge ${STAGE_COLORS[r.stage]}`}>{STAGE_LABELS[r.stage]}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={stuck ? 'text-red-600 font-semibold' : 'text-gray-600'}>{r.days_in_stage}d {stuck && '⚠️'}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{r.assigned_to_name || '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-100 rounded-full h-1.5 w-20">
                            <div className="bg-brand-600 h-1.5 rounded-full" style={{ width: `${progress}%` }} />
                          </div>
                          <span className="text-xs text-gray-400">{progress}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {r.stage !== 'active' && (
                          <select className="text-xs border border-gray-200 rounded px-2 py-1" defaultValue="" onChange={e => e.target.value && updateStage(r.id, e.target.value)}>
                            <option value="">Move to…</option>
                            {STAGES.slice(stageIdx + 1).map(s => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'requests' && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Company','Contact','Mobile','Services Interested','Notes','Submitted By','Status','Action'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {requests.length === 0 ? <tr><td colSpan={8} className="px-4 py-6 text-center text-gray-400">No requests yet.</td></tr>
              : requests.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{r.company_name}</td>
                  <td className="px-4 py-3 text-gray-600">{r.contact_person || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{r.mobile || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(r.services_interested || []).map(s => <span key={s} className="badge bg-brand-100 text-brand-700">{s}</span>)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{r.notes || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{r.submitted_by_name}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${r.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : r.status === 'processing' ? 'bg-blue-100 text-blue-700' : r.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{r.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {r.status === 'pending' && (
                      <div className="flex gap-1">
                        <button onClick={() => api.put(`/onboarding-requests/${r.id}/status`, { status:'processing' }).then(load)} className="text-xs text-brand-600 hover:underline">Process</button>
                        <button onClick={() => api.put(`/onboarding-requests/${r.id}/status`, { status:'completed' }).then(load)} className="text-xs text-green-600 hover:underline ml-2">Done</button>
                      </div>
                    )}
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
