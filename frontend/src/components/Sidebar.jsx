import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const NAV = [
  { to: '/',            label: 'Dashboard',         icon: '⊞',  roles: ['admin','accounts_staff','support_staff','sales_rep'] },
  { to: '/customers',   label: 'Customers',          icon: '👥', roles: ['admin','accounts_staff','support_staff','sales_rep'] },
  { to: '/financial',   label: 'Financial',          icon: '₹',  roles: ['admin','accounts_staff'] },
  { to: '/onboarding',  label: 'Onboarding',         icon: '🚀', roles: ['admin','support_staff','accounts_staff'] },
  { to: '/migration',   label: 'Migration',          icon: '🔄', roles: ['admin','support_staff','accounts_staff'] },
  { to: '/alerts',      label: 'Alerts',             icon: '🔔', roles: ['admin','accounts_staff','support_staff','sales_rep'] },
  { to: '/reports',     label: 'Reports',            icon: '📊', roles: ['admin'] },
  { to: '/new-request', label: 'Submit Interest',    icon: '➕', roles: ['sales_rep'] },
  { to: '/users',       label: 'Users',              icon: '⚙️', roles: ['admin'] },
  { to: '/vendors',     label: 'Vendors',            icon: '🏢', roles: ['admin'] },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  const links = NAV.filter(n => n.roles.includes(user?.role));

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={onClose} />
      )}

      <aside className={`
        fixed inset-y-0 left-0 z-30 w-60 bg-white border-r border-gray-200 flex flex-col
        transform transition-transform duration-200
        ${open ? 'translate-x-0' : '-translate-x-full'}
        lg:relative lg:translate-x-0
      `}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold text-sm">O</div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">Ojiva AI</p>
            <p className="text-xs text-gray-400">Account Dashboard</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              <span className="text-base">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        <div className="px-4 py-4 border-t border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-semibold text-sm">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
              <p className="text-xs text-gray-400 capitalize">{user?.role?.replace('_', ' ')}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full text-left text-xs text-gray-400 hover:text-red-500 transition-colors">
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
