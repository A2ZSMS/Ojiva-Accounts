import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';

const STATUS_BADGE = { active:'bg-green-100 text-green-700', onboarding:'bg-yellow-100 text-yellow-700', inactive:'bg-gray-100 text-gray-500', suspended:'bg-red-100 text-red-700' };
const BILLING_BADGE = { prepaid:'bg-blue-100 text-blue-700', postpaid:'bg-purple-100 text-purple-700', mixed:'bg-orange-100 text-orange-700' };

export default function CustomerDetail() {
  const { id } = useParams();
  const { can } = useAuth();
  const [customer, setCustomer]         = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [invoices, setInvoices]         = useState([]);
  const [onboarding, setOnboarding]     = useState([]);
  const [tab, setTab]                   = useState('overview');
  const [loading, setLoading]           = useState(true);
  const [showPayment, setShowPayment]   = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [c, t, inv, ob] = await Promise.all([
        api.get(`/customers/${id}`),
        can('admin','accounts_staff') ? api.get(`/financial/transactions/${id}`) : Promise.resolve({ data: [] }),
        can('admin','accounts_staff') ? api.get(`/financial/invoices/${id}`) : Promise.resolve({ data: [] }),
        api.get(`/onboarding/customer/${id}`),
      ]);
      setCustomer(c.data); setTransactions(t.data); setInvoices(inv.data); setOnboarding(ob.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600" /></div>;
  if (!customer) return <p className="text-red-500">Customer not found.</p>;

  const lowBalance = parseFloat(customer.current_balance) < parseFloat(customer.balance_threshold);

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Link to="/customers" className="text-xs text-gray-400 hover:text-brand-600">← Customers</Link>
          </div>
          <h2 className="text-xl font-bold text-gray-900">{customer.company_name}</h2>
          <div className="flex items-center gap-2 mt-1">
            <span className="font-mono text-sm text-brand-700">{customer.customer_id}</span>
            <span className={`badge ${STATUS_BADGE[customer.status]}`}>{customer.status}</span>
            <span className={`badge ${BILLING_BADGE[customer.billing_type]}`}>{customer.billing_type}</span>
          </div>
        </div>
        {can('admin','accounts_staff') && (
          <button className="btn-primary" onClick={() => setShowPayment(true)}>+ Add Payment</button>
        )}
      </div>

      {/* Balance card */}
      {can('admin','accounts_staff') && (
        <div className={`card p-5 ${lowBalance ? 'border-red-200 bg-red-50' : ''}`}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-gray-500">Current Balance</p>
              <p className={`text-2xl font-bold ${lowBalance ? 'text-red-600' : 'text-gray-900'}`}>
                ₹{Number(customer.current_balance || 0).toLocaleString('en-IN')}
                {lowBalance && <span className="text-xs ml-1">⚠️ Low</span>}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Alert Threshold</p>
              <p className="text-lg font-semibold text-gray-700">₹{Number(customer.balance_threshold).toLocaleString('en-IN')}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Last Recharge</p>
              <p className="text-sm font-medium text-gray-700">{lastRecharge(transactions)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Total Paid (lifetime)</p>
              <p className="text-sm font-medium text-gray-700">₹{totalPaid(transactions).toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        {[['overview','Overview'],['transactions','Transactions'],['invoices','Invoices'],['onboarding','Onboarding']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab === key ? 'border-brand-600 text-brand-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card p-5 space-y-3">
            <h4 className="font-semibold text-sm text-gray-700">Contact Details</h4>
            <Field label="Contact Person" value={customer.contact_person} />
            <Field label="Email"          value={customer.email} />
            <Field label="Mobile"         value={customer.mobile} />
            <Field label="Sales Rep"      value={customer.sales_rep_name} />
            <Field label="Created"        value={new Date(customer.created_at).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })} />
          </div>
          <div className="card p-5 space-y-3">
            <h4 className="font-semibold text-sm text-gray-700">Services</h4>
            {customer.services?.length > 0 ? customer.services.map(s => (
              <div key={s.service_type} className="flex items-center justify-between text-sm">
                <span className="font-medium text-gray-700">{s.service_type}</span>
                <span className={`badge ${s.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{s.status}</span>
              </div>
            )) : <p className="text-sm text-gray-400">No services assigned.</p>}
          </div>
          {customer.notes && (
            <div className="card p-5 md:col-span-2">
              <h4 className="font-semibold text-sm text-gray-700 mb-2">Notes</h4>
              <p className="text-sm text-gray-600">{customer.notes}</p>
            </div>
          )}
        </div>
      )}

      {tab === 'transactions' && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Date','Type','Amount','Mode','Reference','By'].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {transactions.length === 0 ? <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-400">No transactions yet.</td></tr>
              : transactions.map(t => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500">{new Date(t.created_at).toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-3"><span className={`badge ${typeColor(t.type)}`}>{t.type.replace('_',' ')}</span></td>
                  <td className={`px-4 py-3 font-medium ${['deduction','adjustment'].includes(t.type) ? 'text-red-600' : 'text-green-600'}`}>
                    {['deduction','adjustment'].includes(t.type) ? '-' : '+'}₹{Number(t.amount).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{t.payment_mode || '—'}</td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">{t.reference_number || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{t.created_by_name || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'invoices' && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Invoice #','Amount','Paid','Pending','Due Date','Status'].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {invoices.length === 0 ? <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-400">No invoices yet.</td></tr>
              : invoices.map(inv => (
                <tr key={inv.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-brand-700">{inv.invoice_number}</td>
                  <td className="px-4 py-3">₹{Number(inv.amount).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-green-600">₹{Number(inv.paid_amount).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-red-600">₹{Number(inv.amount - inv.paid_amount).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-gray-500">{inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : '—'}</td>
                  <td className="px-4 py-3"><span className={`badge ${invStatus(inv.status)}`}>{inv.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'onboarding' && (
        <div className="space-y-4">
          {onboarding.length === 0 ? <p className="text-gray-400 text-sm">No onboarding records.</p>
          : onboarding.map(ob => (
            <div key={ob.id} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900">{ob.service_type}</span>
                  <span className="badge bg-brand-100 text-brand-700">{ob.stage.replace(/_/g,' ')}</span>
                </div>
                <span className="text-xs text-gray-400">{ob.days_in_stage} days in stage</span>
              </div>
              <div className="space-y-2">
                {ob.checklist?.map(item => (
                  <div key={item.id} className="flex items-center gap-2 text-sm">
                    <span className={item.is_completed ? 'text-green-500' : 'text-gray-300'}>
                      {item.is_completed ? '✓' : '○'}
                    </span>
                    <span className={item.is_completed ? 'text-gray-500 line-through' : 'text-gray-700'}>{item.item_name}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showPayment && <AddPaymentModal customerId={id} onClose={() => { setShowPayment(false); load(); }} />}
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-900">{value || '—'}</span>
    </div>
  );
}

function AddPaymentModal({ customerId, onClose }) {
  const [form, setForm] = useState({ type:'top_up', amount:'', payment_mode:'bank_transfer', reference_number:'', notes:'' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async e => {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      await api.post('/financial/transactions', { ...form, customer_id: customerId, amount: parseFloat(form.amount) });
      onClose();
    } catch (err) { setError(err.response?.data?.error || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-semibold text-gray-900">Add Transaction</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <div>
            <label className="label">Type</label>
            <select className="input" value={form.type} onChange={e => setForm(f => ({...f, type: e.target.value}))}>
              <option value="top_up">Top Up</option>
              <option value="invoice_payment">Invoice Payment</option>
              <option value="partial_payment">Partial Payment</option>
              <option value="deduction">Deduction</option>
              <option value="adjustment">Adjustment</option>
              <option value="refund">Refund</option>
            </select>
          </div>
          <div>
            <label className="label">Amount (₹) *</label>
            <input className="input" type="number" step="0.01" required value={form.amount} onChange={e => setForm(f => ({...f, amount: e.target.value}))} />
          </div>
          <div>
            <label className="label">Payment Mode</label>
            <select className="input" value={form.payment_mode} onChange={e => setForm(f => ({...f, payment_mode: e.target.value}))}>
              {['bank_transfer','upi','neft','rtgs','cheque','cash','other'].map(m => <option key={m} value={m}>{m.replace('_',' ').toUpperCase()}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Reference Number</label>
            <input className="input" value={form.reference_number} onChange={e => setForm(f => ({...f, reference_number: e.target.value}))} />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input" rows={2} value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

const lastRecharge = txns => {
  const t = txns.find(t => t.type === 'top_up');
  return t ? new Date(t.created_at).toLocaleDateString('en-IN') : '—';
};
const totalPaid = txns => txns.filter(t => ['top_up','invoice_payment','partial_payment'].includes(t.type)).reduce((s, t) => s + parseFloat(t.amount), 0);
const typeColor = type => ({ top_up:'bg-green-100 text-green-700', invoice_payment:'bg-blue-100 text-blue-700', partial_payment:'bg-yellow-100 text-yellow-700', deduction:'bg-red-100 text-red-700', adjustment:'bg-gray-100 text-gray-600', refund:'bg-purple-100 text-purple-700' }[type] || 'bg-gray-100 text-gray-600');
const invStatus = s => ({ pending:'bg-yellow-100 text-yellow-700', partial:'bg-orange-100 text-orange-700', paid:'bg-green-100 text-green-700', overdue:'bg-red-100 text-red-700' }[s] || '');
