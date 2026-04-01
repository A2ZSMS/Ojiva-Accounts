import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Layout, Avatar, Typography, Tooltip } from 'antd';
import {
  DashboardOutlined, TeamOutlined, DollarOutlined,
  RocketOutlined, SwapOutlined, BellOutlined, BookOutlined,
  BarChartOutlined, PlusCircleOutlined, SettingOutlined,
  ShopOutlined, PoweroffOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
} from '@ant-design/icons';
import { useAuth } from '../../contexts/AuthContext';

const { Sider } = Layout;
const { Text } = Typography;

/* Each nav item has a `module` key that maps to user_permissions */
const NAV_GROUPS = [
  {
    label: null,
    items: [
      { to: '/',           label: 'Dashboard',      icon: DashboardOutlined,  module: 'dashboard' },
      { to: '/customers',  label: 'Customers',       icon: TeamOutlined,       module: 'customers' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/financial',  label: 'Financial',       icon: DollarOutlined,     module: 'financial'  },
      { to: '/onboarding', label: 'Onboarding',      icon: RocketOutlined,     module: 'onboarding' },
      { to: '/migration',  label: 'Migration',       icon: SwapOutlined,       module: 'migration'  },
      { to: '/accounting', label: 'Accounting',      icon: BookOutlined,       module: 'accounting' },
      { to: '/alerts',     label: 'Alerts',          icon: BellOutlined,       module: 'alerts'     },
    ],
  },
  {
    label: 'Admin',
    items: [
      { to: '/reports',    label: 'Reports',         icon: BarChartOutlined,   module: 'reports'  },
      { to: '/users',      label: 'Users',           icon: SettingOutlined,    module: 'users'    },
      { to: '/vendors',    label: 'Vendors',         icon: ShopOutlined,       module: 'vendors'  },
    ],
  },
  {
    label: 'Sales',
    items: [
      { to: '/new-request', label: 'Submit Interest', icon: PlusCircleOutlined, module: null, roles: ['sales_rep'] },
    ],
  },
];

export default function Sidebar({ collapsed, onCollapse }) {
  const { user, logout, canModule } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  /* Determine active path */
  const selectedPath = (() => {
    if (location.pathname === '/') return '/';
    const all = NAV_GROUPS.flatMap(g => g.items);
    const match = all.find(l => l.to !== '/' && location.pathname.startsWith(l.to));
    return match?.to || '/';
  })();

  /* Check if a nav item is visible to current user */
  const isVisible = (item) => {
    if (item.roles) return item.roles.includes(user?.role);
    if (item.module === null) return true;
    return canModule(item.module);
  };

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <Sider
      collapsible
      collapsed={collapsed}
      onCollapse={onCollapse}
      width={220}
      collapsedWidth={64}
      breakpoint="lg"
      trigger={null}
      style={{
        background: '#ffffff',
        borderRight: '1px solid #e5e7eb',
        position: 'sticky',
        top: 0,
        height: '100vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '1px 0 4px rgba(0,0,0,0.04)',
      }}
    >
      {/* Logo */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: collapsed ? 0 : 10,
        padding: '14px 16px', borderBottom: '1px solid #f0f0f0',
        justifyContent: collapsed ? 'center' : 'flex-start',
        height: 56, flexShrink: 0,
      }}>
        <div style={{
          width: 34, height: 34, borderRadius: 8,
          background: 'linear-gradient(135deg, #0d9488, #0f766e)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: 15, letterSpacing: -1 }}>O</span>
        </div>
        {!collapsed && (
          <div style={{ overflow: 'hidden' }}>
            <div style={{ color: '#0d9488', fontWeight: 700, fontSize: 14, lineHeight: 1.2, letterSpacing: '-0.3px' }}>Ojiva AI</div>
            <div style={{ color: '#9ca3af', fontSize: 10, fontWeight: 500 }}>Accounts Dashboard</div>
          </div>
        )}
      </div>

      {/* Nav Groups */}
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '8px 0' }}>
        {NAV_GROUPS.map((group, gi) => {
          const visibleItems = group.items.filter(isVisible);
          if (visibleItems.length === 0) return null;
          return (
            <div key={gi}>
              {!collapsed && group.label && (
                <div style={{
                  fontSize: 10, fontWeight: 700, color: '#9ca3af',
                  letterSpacing: '0.08em', textTransform: 'uppercase',
                  padding: '12px 16px 4px',
                }}>
                  {group.label}
                </div>
              )}
              {collapsed && group.label && gi > 0 && (
                <div style={{ height: 1, background: '#f3f4f6', margin: '6px 10px' }} />
              )}
              {visibleItems.map(item => {
                const isActive = selectedPath === item.to;
                const Icon = item.icon;
                return (
                  <Tooltip key={item.to} title={collapsed ? item.label : ''} placement="right">
                    <div
                      onClick={() => navigate(item.to)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: collapsed ? '10px 0' : '9px 16px',
                        justifyContent: collapsed ? 'center' : 'flex-start',
                        cursor: 'pointer',
                        borderLeft: isActive ? '3px solid #0d9488' : '3px solid transparent',
                        background: isActive ? '#f0fdfa' : 'transparent',
                        borderRadius: collapsed ? 0 : '0 8px 8px 0',
                        marginRight: collapsed ? 0 : 8,
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = '#f9fafb'; }}
                      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                    >
                      <Icon style={{ fontSize: 16, color: isActive ? '#0d9488' : '#6b7280', flexShrink: 0 }} />
                      {!collapsed && (
                        <span style={{
                          fontSize: 13, fontWeight: isActive ? 600 : 400,
                          color: isActive ? '#0d9488' : '#374151',
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                        }}>
                          {item.label}
                        </span>
                      )}
                    </div>
                  </Tooltip>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Collapse toggle */}
      <div
        onClick={() => onCollapse(!collapsed)}
        style={{
          display: 'flex', alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-end',
          padding: '8px 14px', borderTop: '1px solid #f0f0f0',
          cursor: 'pointer', color: '#9ca3af', fontSize: 14,
        }}
      >
        {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
      </div>

      {/* User footer */}
      <div style={{
        borderTop: '1px solid #f0f0f0',
        padding: collapsed ? '10px 0' : '10px 14px',
        display: 'flex', alignItems: 'center', gap: 10,
        justifyContent: collapsed ? 'center' : 'flex-start', flexShrink: 0,
      }}>
        <Tooltip title={collapsed ? `${user?.name} — Sign out` : ''} placement="right">
          <Avatar
            size={30}
            style={{ background: '#0d9488', flexShrink: 0, cursor: collapsed ? 'pointer' : 'default', fontWeight: 600, fontSize: 12 }}
            onClick={collapsed ? handleLogout : undefined}
          >
            {user?.name?.[0]?.toUpperCase()}
          </Avatar>
        </Tooltip>
        {!collapsed && (
          <>
            <div style={{ flex: 1, overflow: 'hidden', minWidth: 0 }}>
              <div style={{ color: '#111827', fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name}
              </div>
              <div style={{ color: '#9ca3af', fontSize: 10, textTransform: 'capitalize' }}>
                {user?.role?.replace(/_/g, ' ')}
              </div>
            </div>
            <Tooltip title="Sign out">
              <PoweroffOutlined
                onClick={handleLogout}
                style={{ color: '#d1d5db', cursor: 'pointer', fontSize: 13, flexShrink: 0 }}
                onMouseEnter={e => (e.currentTarget.style.color = '#ef4444')}
                onMouseLeave={e => (e.currentTarget.style.color = '#d1d5db')}
              />
            </Tooltip>
          </>
        )}
      </div>
    </Sider>
  );
}
