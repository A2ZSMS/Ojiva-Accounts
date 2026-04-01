import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Layout as AntLayout } from 'antd';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const { Content } = AntLayout;

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <AntLayout style={{ minHeight: '100vh', background: '#f5f7fa' }}>
      <Sidebar collapsed={collapsed} onCollapse={setCollapsed} />
      <AntLayout style={{ background: '#f5f7fa' }}>
        <Topbar collapsed={collapsed} onToggle={() => setCollapsed(c => !c)} />
        <Content style={{ background: '#f5f7fa', overflowY: 'auto', flex: 1 }}>
          <div style={{ padding: '20px 24px', maxWidth: 1600, margin: '0 auto', width: '100%' }}>
            <Outlet />
          </div>
        </Content>
      </AntLayout>
    </AntLayout>
  );
}
