import React, { useEffect, useState } from 'react';
import { Drawer, Card, Input, Button, Space, Typography, Empty, Spin, Tag } from 'antd';
import { SendOutlined } from '@ant-design/icons';
import api from '../../api';
import { timeAgo } from '../../shared/constants';

const { Text } = Typography;

const SERVICE_COLOR = {
  SMS: '#0d9488', RCS: '#6366f1', WABA: '#f59e0b',
  Voice: '#3b82f6', Chatbot: '#8b5cf6', AI_Agent: '#ec4899',
};

export default function OnboardingNotesPanel({ record, onClose }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchNotes = async () => {
    if (!record) return;
    setLoading(true);
    try {
      const res = await api.get(`/onboarding/${record.id}/notes`);
      setNotes(res.data);
    } catch {
      setNotes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (record) {
      setNotes([]);
      setBody('');
      fetchNotes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record]);

  const handleAdd = async () => {
    if (!body.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/onboarding/${record.id}/notes`, { body: body.trim() });
      setBody('');
      await fetchNotes();
    } finally {
      setSubmitting(false);
    }
  };

  const drawerTitle = record ? (
    <Space size={8}>
      <Text strong style={{ fontSize: 15 }}>{record.company_name}</Text>
      <Tag
        style={{
          background: SERVICE_COLOR[record.service_type] || '#0d9488',
          color: '#fff',
          border: 'none',
          fontSize: 11,
        }}
      >
        {record.service_type}
      </Tag>
    </Space>
  ) : null;

  return (
    <Drawer
      title={drawerTitle}
      placement="right"
      width={420}
      open={!!record}
      onClose={onClose}
      styles={{
        body: {
          display: 'flex',
          flexDirection: 'column',
          padding: 16,
          gap: 12,
          height: '100%',
        },
      }}
    >
      {/* Notes list — scrollable area */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 120 }}>
            <Spin />
          </div>
        ) : notes.length === 0 ? (
          <Empty description="No notes yet" style={{ marginTop: 32 }} />
        ) : (
          notes.map(note => (
            <Card
              key={note.id}
              size="small"
              bordered={false}
              style={{ background: '#f9fafb', borderLeft: '3px solid #0d9488' }}
              bodyStyle={{ padding: '10px 12px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text strong style={{ fontSize: 12, color: '#374151' }}>
                  {note.author_name || 'Unknown'}
                </Text>
                <Text type="secondary" style={{ fontSize: 11 }}>
                  {timeAgo(note.created_at)}
                </Text>
              </div>
              <Text style={{ fontSize: 13, color: '#111827', whiteSpace: 'pre-wrap' }}>
                {note.body}
              </Text>
            </Card>
          ))
        )}
      </div>

      {/* Add note form — pinned at bottom */}
      <div
        style={{
          borderTop: '1px solid #e5e7eb',
          paddingTop: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <Input.TextArea
          rows={3}
          placeholder="Write a note…"
          value={body}
          onChange={e => setBody(e.target.value)}
          onPressEnter={e => {
            if (e.ctrlKey || e.metaKey) handleAdd();
          }}
          style={{ resize: 'none' }}
        />
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={handleAdd}
          loading={submitting}
          disabled={!body.trim()}
          style={{ background: '#0d9488', borderColor: '#0d9488', alignSelf: 'flex-end' }}
        >
          Add Note
        </Button>
      </div>
    </Drawer>
  );
}
