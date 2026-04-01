import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider } from 'antd';
import App from './App';
import './index.css';

const antdTheme = {
  token: {
    colorPrimary: '#0d9488',
    colorLink: '#0d9488',
    colorSuccess: '#10b981',
    colorWarning: '#f59e0b',
    colorError: '#ef4444',
    colorInfo: '#3b82f6',
    borderRadius: 8,
    borderRadiusLG: 12,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif',
    fontSize: 14,
    controlHeight: 36,
    boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  },
  components: {
    Layout: {
      siderBg: '#ffffff',
      bodyBg: '#f5f7fa',
      headerBg: '#ffffff',
      headerHeight: 56,
      headerPadding: '0 24px',
    },
    Menu: {
      darkItemBg: '#111827',
      darkSubMenuItemBg: '#1f2937',
      darkItemSelectedBg: '#0d9488',
      darkItemHoverBg: '#1f2937',
      darkItemColor: '#9ca3af',
      darkItemSelectedColor: '#ffffff',
      itemBorderRadius: 8,
    },
    Card: {
      borderRadiusLG: 12,
      paddingLG: 20,
    },
    Table: {
      headerBg: '#f9fafb',
      headerColor: '#6b7280',
      rowHoverBg: '#f9fafb',
      borderRadius: 12,
    },
    Button: {
      borderRadius: 8,
      fontWeight: 500,
    },
    Input: {
      borderRadius: 8,
    },
    Select: {
      borderRadius: 8,
    },
    Tag: {
      borderRadius: 20,
    },
    Tabs: {
      inkBarColor: '#0d9488',
      itemSelectedColor: '#0d9488',
      itemHoverColor: '#0d9488',
    },
  },
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <ConfigProvider theme={antdTheme}>
    <App />
  </ConfigProvider>
);
