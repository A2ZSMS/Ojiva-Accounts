import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Layout, Badge, Typography, Space, Button, Tooltip, Avatar } from 'antd';
import {
  BellOutlined,
  CalendarOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import api from '../../api';
import { useAuth } from '../../contexts/AuthContext';

const { Header } = Layout;
const { Text } = Typography;

const PAGE_TITLES = {
  '/':            'Dashboard',
  '/customers':   'Customers',
  '/financial':   'Financial',
  '/onboarding':  'Onboarding Tracker',
  '/migration':   'Migration Tracker',
  '/alerts':      'Alerts',
  '/accounting':  'Accounting',
  '/reports':     'Reports & Analytics',
  '/new-request': 'Submit Interest',
  '/users':       'User Management',
  '/vendors':     'Vendor Master',
};

export default function Topbar({ collapsed, onToggle }) {
  const location = useLocation();
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    api.get('/alerts/unread-count').then(r => setUnread(r.data.count)).catch(() => {});
    const id = setInterval(() => {
      api.get('/alerts/unread-count').then(r => setUnread(r.data.count)).catch(() => {});
    }, 60000);
    return () => clearInterval(id);
  }, []);

  const title = Object.entries(PAGE_TITLES).find(([path]) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)
  )?.[1] || 'Dashboard';

  const dateStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });

  return (
    <Header style={{
      background: '#ffffff',
      padding: '0 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottom: '1px solid #e5e7eb',
      height: 56,
      lineHeight: '56px',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      {/* Left */}
      <Space size={12}>
        <Button
          type="text"
          icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={onToggle}
          style={{ fontSize: 15, color: '#9ca3af', display: 'none' }}
        />
        <Text strong style={{ fontSize: 15, color: '#111827' }}>{title}</Text>
      </Space>

      {/* Right */}
      <Space size={16}>
        <Space size={4} style={{ color: '#9ca3af', fontSize: 12 }}>
          <CalendarOutlined />
          <span>{dateStr}</span>
        </Space>

        <Link to="/alerts">
          <Tooltip title={unread > 0 ? `${unread} unread alerts` : 'Alerts'}>
            <Badge count={unread} size="small" offset={[-2, 2]}
              styles={{ indicator: { background: '#ef4444', boxShadow: 'none' } }}>
              <Button
                type="text"
                icon={<BellOutlined />}
                style={{ color: unread > 0 ? '#0d9488' : '#9ca3af', fontSize: 16 }}
              />
            </Badge>
          </Tooltip>
        </Link>

        <Space size={8}>
          <Avatar size={28} style={{ background: '#0d9488', fontSize: 11, fontWeight: 600 }}>
            {user?.name?.[0]?.toUpperCase()}
          </Avatar>
          <div style={{ lineHeight: 1.3 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#111827' }}>{user?.name}</div>
            <div style={{ fontSize: 10, color: '#9ca3af', textTransform: 'capitalize' }}>{user?.role?.replace(/_/g,' ')}</div>
          </div>
        </Space>
      </Space>
    </Header>
  );
}
