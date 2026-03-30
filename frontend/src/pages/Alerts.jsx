import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const ALERT_ICONS = { low_balance:'⚠️', new_customer:'🎉', onboarding_stuck:'🚧', migration_stuck:'🔄', customer_inactive:'😴', payment_due:'💳', payment_overdue:'🔴', new_onboarding_request:'📥' };
const ALERT_COLORS = { low_balance:'border-l-red-400', new_customer:'border-l-green-400', onboarding_stuck:'border-l-yellow-400', migration_stuck:'border-l-orange-400', payment_due:'border-l-blue-400', payment_overdue:'border-l-red-500', new_onboarding_request:'border-l-brand-400', customer_inactive:'border-l-gray-400' };

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const load = () => {
    api.get('/alerts').then(r => setAlerts(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    await api.put(`/alerts/${id}/read`);
    setAlerts(a => a.map(x => x.id === id ? { ...x, is_read: true } : x));
  };

  const markAllRead = async () => {
    await api.put('/alerts/mark-all-read');
    setAlerts(a => a.map(x => ({ ...x, is_read: true })));
  };

  const filtered = filter === 'unread' ? alerts.filter(a => !a.is_read) : alerts;
  const unreadCount = alerts.filter(a => !a.is_read).length;

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {[['all','All'], ['unread',`Unread (${unreadCount})`]].map(([key, label]) => (
            <button key={key} onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${filter === key ? 'bg-brand-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
              {label}
            </button>
          ))}
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="text-sm text-brand-600 hover:underline">Mark all read</button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">🔔</p>
          <p className="text-gray-500">No alerts to show.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(a => (
            <div key={a.id}
              className={`card p-4 border-l-4 ${ALERT_COLORS[a.type] || 'border-l-gray-300'} ${!a.is_read ? 'bg-brand-50' : ''}`}>
              <div className="flex items-start gap-3">
                <span className="text-xl mt-0.5">{ALERT_ICONS[a.type] || '🔔'}</span>
                <div className="flex-1">
                  <p className={`text-sm ${!a.is_read ? 'font-medium text-gray-900' : 'text-gray-600'}`}>{a.message}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-gray-400">{timeAgo(a.created_at)}</span>
                    {a.customer_id && (
                      <Link to={`/customers/${a.customer_id}`} className="text-xs text-brand-600 hover:underline">
                        View customer →
                      </Link>
                    )}
                  </div>
                </div>
                {!a.is_read && (
                  <button onClick={() => markRead(a.id)} className="text-xs text-gray-400 hover:text-gray-600 shrink-0">✓ Read</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
