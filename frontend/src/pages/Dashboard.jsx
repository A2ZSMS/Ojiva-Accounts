import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';

const SERVICE_COLORS = { SMS: '#0d9488', RCS: '#6366f1', WABA: '#f59e0b', Voice: '#3b82f6', Chatbot: '#8b5cf6', AI_Agent: '#ec4899' };

function StatCard({ label, value, sub, color = 'brand', link }) {
  const card = (
    <div className={`card p-5 hover:shadow-md transition-shadow ${link ? 'cursor-pointer' : ''}`}>
      <p className="text-sm text-gray-500 font-medium">{label}</p>
      <p className={`text-3xl font-bold mt-1 text-${color}-600`}>{value ?? '—'}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
  return link ? <Link to={link}>{card}</Link> : card;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(r => setStats(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600" /></div>;
  if (!stats)  return <p className="text-red-500">Failed to load dashboard.</p>;

  const { customers, financial, new_customers, services, onboarding, migration, alerts } = stats;

  const serviceData = services.map(s => ({ name: s.service_type, count: parseInt(s.count) }));

  const onboardingStageLabels = {
    documents_requested: 'Docs Requested',
    documents_received:  'Docs Received',
    submitted:           'Submitted',
    approved:            'Approved',
    account_created:     'Account Created',
    trained:             'Trained',
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">Good {getGreeting()}, {user?.name?.split(' ')[0]} 👋</h3>
        <p className="text-sm text-gray-500 mt-0.5">Here's what's happening today.</p>
      </div>

      {/* Customer stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Customers"    value={customers.total}      link="/customers" />
        <StatCard label="Active"             value={customers.active}     color="green"  link="/customers?status=active" />
        <StatCard label="Onboarding"         value={customers.onboarding} color="yellow" link="/customers?status=onboarding" />
        <StatCard label="New This Month"     value={new_customers.this_month} sub={`${new_customers.this_week} this week · ${new_customers.today} today`} color="brand" />
      </div>

      {/* Financial stats — admin/accounts only */}
      {['admin','accounts_staff'].includes(user?.role) && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Wallet Balance"  value={`₹${Number(financial.total_wallet_balance || 0).toLocaleString('en-IN')}`}  link="/financial" />
          <StatCard label="Low Balance Accounts"  value={financial.low_balance_count}   color="red"    link="/financial" />
          <StatCard label="Pending Dues"          value={`₹${Number(financial.total_pending_dues || 0).toLocaleString('en-IN')}`}    color="yellow" link="/financial" />
          <StatCard label="Overdue Invoices"      value={financial.overdue_invoices}    color="red"    link="/financial" />
        </div>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Service breakdown */}
        <div className="card p-5">
          <h4 className="text-sm font-semibold text-gray-700 mb-4">Customers by Service</h4>
          {serviceData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={serviceData} barSize={36}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip formatter={(v) => [v, 'Customers']} />
                <Bar dataKey="count" radius={[4,4,0,0]}>
                  {serviceData.map(entry => (
                    <Cell key={entry.name} fill={SERVICE_COLORS[entry.name] || '#94a3b8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-gray-400">No service data yet.</p>}
        </div>

        {/* Onboarding pipeline */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-semibold text-gray-700">Onboarding Pipeline</h4>
            <Link to="/onboarding" className="text-xs text-brand-600 hover:underline">View all →</Link>
          </div>
          {onboarding.length > 0 ? (
            <div className="space-y-2">
              {onboarding.map(o => (
                <div key={o.stage} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{onboardingStageLabels[o.stage] || o.stage}</span>
                  <span className="font-semibold text-gray-900">{o.count}</span>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-gray-400">No active onboarding.</p>}
        </div>
      </div>

      {/* Migration progress */}
      {['admin','support_staff','accounts_staff'].includes(user?.role) && migration.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-semibold text-gray-700">Migration Progress</h4>
            <Link to="/migration" className="text-xs text-brand-600 hover:underline">View all →</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {migration.map(m => {
              const pct = m.total > 0 ? Math.round((m.done / m.total) * 100) : 0;
              return (
                <div key={m.service_type} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">{m.service_type}</span>
                    <span className="text-xs text-gray-400">{m.done}/{m.total} done</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-brand-600 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{pct}% migrated</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent alerts */}
      {alerts.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-semibold text-gray-700">Recent Alerts</h4>
            <Link to="/alerts" className="text-xs text-brand-600 hover:underline">View all →</Link>
          </div>
          <div className="space-y-2">
            {alerts.map(a => (
              <div key={a.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50">
                <span className="text-base">{alertIcon(a.type)}</span>
                <div>
                  <p className="text-sm text-gray-700">{a.message}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{timeAgo(a.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

function alertIcon(type) {
  const icons = { low_balance: '⚠️', new_customer: '🎉', onboarding_stuck: '🚧', payment_due: '💳', payment_overdue: '🔴', new_onboarding_request: '📥', customer_inactive: '😴', migration_stuck: '🔄' };
  return icons[type] || '🔔';
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
