import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function Financial() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/financial/summary').then(r => setSummary(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600" /></div>;

  const { balances, invoices, recent_payments } = summary || {};

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Wallet Balance',  value: `₹${Number(balances?.total_wallet_balance||0).toLocaleString('en-IN')}`, color:'text-brand-600' },
          { label: 'Low Balance Accounts',  value: balances?.low_balance_count || 0,                                         color:'text-red-600' },
          { label: 'Total Pending Dues',    value: `₹${Number(invoices?.total_pending||0).toLocaleString('en-IN')}`,         color:'text-yellow-600' },
          { label: 'Overdue Invoices',      value: invoices?.overdue_count || 0,                                              color:'text-red-600' },
        ].map(c => (
          <div key={c.label} className="card p-5">
            <p className="text-sm text-gray-500">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Recent payments */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h4 className="font-semibold text-sm text-gray-700">Recent Payments</h4>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>{['Date','Customer','Type','Amount','Mode'].map(h => (
              <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {!recent_payments?.length ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400">No recent payments.</td></tr>
            ) : recent_payments.map(t => (
              <tr key={t.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-500">{new Date(t.created_at).toLocaleDateString('en-IN')}</td>
                <td className="px-4 py-3">
                  <Link to={`/customers/${t.customer_id}`} className="text-brand-600 hover:underline font-medium">{t.company_name}</Link>
                  <span className="text-xs text-gray-400 ml-1">({t.cust_id})</span>
                </td>
                <td className="px-4 py-3 capitalize text-gray-600">{t.type.replace(/_/g,' ')}</td>
                <td className="px-4 py-3 font-medium text-green-600">+₹{Number(t.amount).toLocaleString('en-IN')}</td>
                <td className="px-4 py-3 text-gray-500">{t.payment_mode || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-sm text-gray-400">
        To view individual customer transactions and invoices, open the customer record from{' '}
        <Link to="/customers" className="text-brand-600 hover:underline">Customers</Link>.
      </p>
    </div>
  );
}
