import React, { useEffect, useState } from 'react';
import api from '../api';

export default function Reports() {
  const [daily, setDaily]     = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [date, setDate]       = useState(new Date().toISOString().split('T')[0]);
  const [year, setYear]       = useState(new Date().getFullYear());
  const [month, setMonth]     = useState(new Date().getMonth() + 1);
  const [loading, setLoading] = useState(false);
  const [triggering, setTrigger] = useState(false);
  const [tab, setTab]         = useState('daily');

  const loadDaily = () => {
    setLoading(true);
    api.get(`/reports/daily?date=${date}`).then(r => setDaily(r.data)).finally(() => setLoading(false));
  };

  const loadMonthly = () => {
    setLoading(true);
    api.get(`/reports/monthly?year=${year}&month=${month}`).then(r => setMonthly(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { loadDaily(); }, [date]);
  useEffect(() => { loadMonthly(); }, [year, month]);

  const triggerMake = async () => {
    setTrigger(true);
    try {
      await api.post('/reports/trigger-make');
      alert('Report sent to Make.com successfully.');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to trigger Make.com');
    } finally { setTrigger(false); }
  };

  return (
    <div className="space-y-4 max-w-4xl">
      {/* Tab bar + Make.com trigger */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {[['daily','Daily Report'],['monthly','Monthly Report']].map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === key ? 'bg-brand-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
              {label}
            </button>
          ))}
        </div>
        <button onClick={triggerMake} disabled={triggering} className="btn-secondary text-sm flex items-center gap-2">
          <span>⚡</span> {triggering ? 'Sending…' : 'Send to Make.com'}
        </button>
      </div>

      {tab === 'daily' && (
        <>
          <div className="flex items-center gap-3">
            <label className="label mb-0">Date:</label>
            <input type="date" className="input w-44" value={date} onChange={e => setDate(e.target.value)} />
            <button onClick={loadDaily} className="btn-secondary text-sm">Refresh</button>
          </div>

          {loading ? <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600" /></div>
          : daily && (
            <div className="space-y-4">
              {/* Summary cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="card p-4">
                  <p className="text-xs text-gray-500">Payments Received</p>
                  <p className="text-2xl font-bold text-green-600">₹{Number(daily.payments_received.total || 0).toLocaleString('en-IN')}</p>
                  <p className="text-xs text-gray-400">{daily.payments_received.count} transactions</p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-gray-500">New Customers</p>
                  <p className="text-2xl font-bold text-brand-600">{daily.new_customers.count}</p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-gray-500">Low Balance Accounts</p>
                  <p className="text-2xl font-bold text-red-600">{daily.low_balance.count}</p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-gray-500">Overdue Invoices</p>
                  <p className="text-2xl font-bold text-red-600">{daily.overdue_invoices.count}</p>
                </div>
              </div>

              {/* Low balance table */}
              {daily.low_balance.count > 0 && (
                <div className="card overflow-hidden">
                  <div className="px-4 py-3 bg-red-50 border-b border-red-100">
                    <h4 className="text-sm font-semibold text-red-700">⚠️ Low Balance Customers</h4>
                  </div>
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b">
                      <tr>{['Customer','Balance','Threshold','Sales Rep'].map(h => <th key={h} className="text-left px-4 py-2 text-xs font-medium text-gray-500 uppercase">{h}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {daily.low_balance.records.map(c => (
                        <tr key={c.customer_id} className="hover:bg-gray-50">
                          <td className="px-4 py-2 font-medium text-gray-900">{c.company_name} <span className="text-xs text-gray-400">({c.customer_id})</span></td>
                          <td className="px-4 py-2 text-red-600 font-medium">₹{Number(c.current_balance).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2 text-gray-500">₹{Number(c.balance_threshold).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2 text-gray-500">{c.sales_rep_name || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Overdue invoices */}
              {daily.overdue_invoices.count > 0 && (
                <div className="card overflow-hidden">
                  <div className="px-4 py-3 bg-red-50 border-b border-red-100">
                    <h4 className="text-sm font-semibold text-red-700">🔴 Overdue / Due Invoices</h4>
                  </div>
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b">
                      <tr>{['Customer','Invoice #','Amount','Paid','Pending','Due Date'].map(h => <th key={h} className="text-left px-4 py-2 text-xs font-medium text-gray-500 uppercase">{h}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {daily.overdue_invoices.records.map(inv => (
                        <tr key={inv.id} className="hover:bg-gray-50">
                          <td className="px-4 py-2 font-medium text-gray-900">{inv.company_name}</td>
                          <td className="px-4 py-2 font-mono text-xs text-brand-700">{inv.invoice_number}</td>
                          <td className="px-4 py-2">₹{Number(inv.amount).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2 text-green-600">₹{Number(inv.paid_amount).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2 text-red-600">₹{Number(inv.amount - inv.paid_amount).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2 text-red-500">{inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {tab === 'monthly' && (
        <>
          <div className="flex items-center gap-3">
            <select className="input w-28" value={month} onChange={e => setMonth(e.target.value)}>
              {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
            </select>
            <select className="input w-24" value={year} onChange={e => setYear(e.target.value)}>
              {[2024, 2025, 2026].map(y => <option key={y}>{y}</option>)}
            </select>
          </div>
          {loading ? <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600" /></div>
          : monthly && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="card p-4">
                  <p className="text-xs text-gray-500">Revenue Collected</p>
                  <p className="text-2xl font-bold text-brand-600">₹{Number(monthly.revenue?.collected || 0).toLocaleString('en-IN')}</p>
                  <p className="text-xs text-gray-400">{monthly.revenue?.payment_count} payments</p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-gray-500">New Customers</p>
                  <p className="text-2xl font-bold text-gray-900">{monthly.new_customers}</p>
                </div>
              </div>
              <div className="card p-5">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Customers by Service</h4>
                <div className="space-y-2">
                  {monthly.service_breakdown.map(s => (
                    <div key={s.service_type} className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">{s.service_type}</span>
                      <span className="font-semibold text-gray-900">{s.total} customers</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
