import React, { useEffect, useState, useCallback } from 'react';
import {
  Timeline, Button, Input, Empty, Spin, Typography, Space,
} from 'antd';
import {
  SwapOutlined, DollarOutlined, RocketOutlined, SettingOutlined, UserAddOutlined,
} from '@ant-design/icons';
import api from '../../api';
import { timeAgo } from '../../shared/constants';

const { Text } = Typography;

const EVENT_META = {
  note_added:       { color: '#6366f1', icon: '📝' },
  status_changed:   { color: '#f59e0b', icon: <SwapOutlined /> },
  payment_received: { color: '#10b981', icon: <DollarOutlined /> },
  stage_changed:    { color: '#3b82f6', icon: <RocketOutlined /> },
  service_updated:  { color: '#8b5cf6', icon: <SettingOutlined /> },
  customer_created: { color: '#10b981', icon: <UserAddOutlined /> },
};

const DEFAULT_COLOR = '#9ca3af';

function EventDot({ type }) {
  const meta = EVENT_META[type];
  const color = meta ? meta.color : DEFAULT_COLOR;
  const icon  = meta ? meta.icon  : null;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 28,
        height: 28,
        borderRadius: '50%',
        background: color + '22',
        border: `2px solid ${color}`,
        color: color,
        fontSize: 13,
        flexShrink: 0,
      }}
    >
      {icon}
    </span>
  );
}

export default function ActivityTab({ customerId }) {
  const [items, setItems]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [noteBody, setNoteBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchActivity = useCallback(() => {
    setLoading(true);
    api.get(`/customers/${customerId}/activity`)
      .then(r => setItems(r.data || []))
      .finally(() => setLoading(false));
  }, [customerId]);

  useEffect(() => { fetchActivity(); }, [fetchActivity]);

  const handleAddNote = async () => {
    const body = noteBody.trim();
    if (!body) return;
    setSubmitting(true);
    try {
      await api.post(`/customers/${customerId}/notes`, { body });
      setNoteBody('');
      fetchActivity();
    } finally {
      setSubmitting(false);
    }
  };

  const timelineItems = items.map(item => {
    const meta  = EVENT_META[item.event_type];
    const color = meta ? meta.color : DEFAULT_COLOR;

    return {
      dot: <EventDot type={item.event_type} />,
      color,
      children: (
        <div style={{ paddingBottom: 4 }}>
          <Text strong style={{ fontSize: 13 }}>{item.title}</Text>
          {item.body && (
            <div style={{ marginTop: 2 }}>
              <Text style={{ fontSize: 13, color: '#374151', whiteSpace: 'pre-wrap' }}>
                {item.body}
              </Text>
            </div>
          )}
          <div style={{ marginTop: 3 }}>
            <Text type="secondary" style={{ fontSize: 11 }}>
              {item.actor_name ? `${item.actor_name} · ` : ''}{timeAgo(item.created_at)}
            </Text>
          </div>
        </div>
      ),
    };
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Add note form */}
      <div
        style={{
          background: '#f0fdfa',
          border: '1px solid #99f6e4',
          borderRadius: 8,
          padding: '12px 14px',
        }}
      >
        <Text strong style={{ fontSize: 12, color: '#0d9488', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Add Note
        </Text>
        <Input.TextArea
          rows={3}
          placeholder="Add a note..."
          value={noteBody}
          onChange={e => setNoteBody(e.target.value)}
          style={{ marginTop: 8, resize: 'vertical' }}
          onKeyDown={e => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleAddNote();
          }}
        />
        <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            type="primary"
            size="small"
            loading={submitting}
            onClick={handleAddNote}
            disabled={!noteBody.trim()}
            style={{ background: '#0d9488', borderColor: '#0d9488' }}
          >
            Add Note
          </Button>
        </div>
      </div>

      {/* Timeline */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
          <Spin />
        </div>
      ) : items.length === 0 ? (
        <Empty description="No activity yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <Timeline items={timelineItems} />
      )}
    </div>
  );
}
