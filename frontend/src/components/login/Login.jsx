import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Alert, Typography, Space } from 'antd';
import { LockOutlined, MailOutlined, LoginOutlined } from '@ant-design/icons';
import { useAuth } from '../../contexts/AuthContext';

const { Title, Text } = Typography;

const STATS = [
  { value: '500+', label: 'Customers Managed' },
  { value: '6',    label: 'Services Tracked'  },
  { value: '3',    label: 'Migration Types'   },
  { value: '✓',    label: 'Real-time Alerts'  },
];

export default function Login() {
  const { login }   = useAuth();
  const navigate    = useNavigate();
  const [form]      = Form.useForm();
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async values => {
    setError('');
    setLoading(true);
    try {
      await login(values.email, values.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex' }}>
      {/* Left — Branding */}
      <div style={{
        display: 'none',
        flex: '0 0 50%',
        background: 'linear-gradient(135deg, #111827 0%, #1f2937 100%)',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '48px',
        position: 'relative',
        overflow: 'hidden',
      }}
        className="login-left"
      >
        {/* Decorative blobs */}
        <div style={{ position: 'absolute', top: -80, left: -80, width: 300, height: 300, borderRadius: '50%', background: '#0d9488', opacity: 0.12, filter: 'blur(60px)' }} />
        <div style={{ position: 'absolute', bottom: -60, right: -60, width: 260, height: 260, borderRadius: '50%', background: '#0d9488', opacity: 0.1, filter: 'blur(50px)' }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          {/* Logo */}
          <Space style={{ marginBottom: 48 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(13,148,136,0.4)' }}>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 20 }}>O</span>
            </div>
            <Text style={{ color: '#fff', fontWeight: 700, fontSize: 18 }}>Ojiva AI</Text>
          </Space>

          <Title level={2} style={{ color: '#fff', margin: 0, lineHeight: 1.3 }}>
            Customer Account<br />Management
          </Title>
          <Text style={{ color: '#9ca3af', fontSize: 14, display: 'block', marginTop: 12, maxWidth: 340, lineHeight: 1.7 }}>
            Manage customers, track onboarding, monitor financials, and oversee migrations — all in one place.
          </Text>
        </div>

        {/* Stats grid */}
        <div style={{ position: 'relative', zIndex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {STATS.map(s => (
            <div key={s.label} style={{
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 12,
              padding: '16px',
            }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#5eead4' }}>{s.value}</div>
              <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right — Form */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f9fafb', padding: 24 }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          {/* Mobile logo */}
          <Space style={{ marginBottom: 32, display: 'flex' }} className="mobile-logo">
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>O</span>
            </div>
            <Text style={{ fontWeight: 700, fontSize: 16, color: '#111827' }}>Ojiva AI</Text>
          </Space>

          <Title level={3} style={{ margin: 0, fontWeight: 700 }}>Welcome back</Title>
          <Text type="secondary" style={{ fontSize: 14 }}>Sign in to your account to continue</Text>

          <Form
            form={form}
            onFinish={submit}
            layout="vertical"
            style={{ marginTop: 28 }}
            size="large"
          >
            <Form.Item
              name="email"
              label="Email address"
              rules={[{ required: true, type: 'email', message: 'Enter a valid email' }]}
            >
              <Input
                prefix={<MailOutlined style={{ color: '#9ca3af' }} />}
                placeholder="you@ojiva.ai"
                autoFocus
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Password"
              rules={[{ required: true, message: 'Password is required' }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#9ca3af' }} />}
                placeholder="••••••••"
              />
            </Form.Item>

            {error && (
              <Form.Item>
                <Alert type="error" message={error} showIcon style={{ borderRadius: 8 }} />
              </Form.Item>
            )}

            <Form.Item style={{ marginBottom: 0 }}>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                icon={<LoginOutlined />}
                block
                size="large"
                style={{ background: '#0d9488', borderColor: '#0d9488', borderRadius: 8, height: 44 }}
              >
                {loading ? 'Signing in…' : 'Sign in'}
              </Button>
            </Form.Item>
          </Form>

          <Text type="secondary" style={{ fontSize: 11, display: 'block', textAlign: 'center', marginTop: 32 }}>
            Ojiva AI Internal Platform · Authorised Access Only
          </Text>
        </div>
      </div>

      <style>{`
        @media (min-width: 1024px) {
          .login-left { display: flex !important; }
          .mobile-logo { display: none !important; }
        }
      `}</style>
    </div>
  );
}
