import React from 'react';
import { Link } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Typography } from 'antd';
import api from '../../api';

const { Text } = Typography;

const STAGES = [
  'documents_requested',
  'documents_received',
  'submitted',
  'approved',
  'account_created',
  'trained',
  'active',
];

const STAGE_LABELS = {
  documents_requested: 'Docs Requested',
  documents_received:  'Docs Received',
  submitted:           'Submitted',
  approved:            'Approved',
  account_created:     'Account Created',
  trained:             'Trained',
  active:              'Active',
};

// Left border accent — kept minimal
const STAGE_ACCENT = {
  documents_requested: '#94a3b8',
  documents_received:  '#60a5fa',
  submitted:           '#fbbf24',
  approved:            '#a78bfa',
  account_created:     '#34d399',
  trained:             '#fb923c',
  active:              '#10b981',
};

const SLA_DAYS = {
  documents_requested: 3,
  documents_received:  2,
  submitted:           5,
  approved:            3,
  account_created:     2,
  trained:             5,
  active:              null,
};

function slaBadge(stage, days) {
  const sla = SLA_DAYS[stage];
  if (sla === null) return { color: '#166534', bg: '#dcfce7', label: '✓ Active' };
  if (days > sla * 1.5) return { color: '#991b1b', bg: '#fee2e2', label: `${days}d — Overdue` };
  if (days > sla)       return { color: '#92400e', bg: '#fef3c7', label: `${days}d — At Risk` };
  return                       { color: '#374151', bg: '#f3f4f6', label: `${days}d` };
}

function OnboardingCard({ record, index, stage }) {
  const r = record;
  const days = r.days_in_stage ?? 0;
  const badge = slaBadge(stage, days);

  return (
    <Draggable draggableId={String(r.id)} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          style={{ marginBottom: 6, ...provided.draggableProps.style }}
        >
          <div style={{
            background: '#fff',
            border: `1px solid ${snapshot.isDragging ? '#6b7280' : '#e5e7eb'}`,
            borderLeft: `3px solid ${STAGE_ACCENT[stage]}`,
            borderRadius: 6,
            padding: '9px 11px',
            boxShadow: snapshot.isDragging ? '0 4px 12px rgba(0,0,0,0.12)' : '0 1px 2px rgba(0,0,0,0.05)',
            cursor: 'grab',
          }}>
            {/* Company name */}
            <div style={{ marginBottom: 5 }}>
              <Link
                to={`/customers/${r.customer_id}`}
                style={{ fontSize: 12, fontWeight: 700, color: '#111827' }}
                onClick={e => e.stopPropagation()}
              >
                {r.company_name}
              </Link>
            </div>

            {/* Service + SLA */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span style={{
                fontSize: 10, fontWeight: 600,
                color: '#374151',
                background: '#f3f4f6',
                border: '1px solid #d1d5db',
                borderRadius: 3,
                padding: '1px 6px',
              }}>
                {r.service_type}
              </span>
              <span style={{
                fontSize: 10, fontWeight: 600,
                color: badge.color,
                background: badge.bg,
                borderRadius: 3,
                padding: '1px 6px',
                flexShrink: 0,
              }}>
                {badge.label}
              </span>
            </div>

            {/* Assigned to */}
            {r.assigned_to_name && (
              <div style={{ marginTop: 5 }}>
                <Text type="secondary" style={{ fontSize: 10 }}>
                  👤 {r.assigned_to_name}
                </Text>
              </div>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
}

function KanbanColumn({ stage, cards }) {
  const accent = STAGE_ACCENT[stage];

  return (
    <div style={{ minWidth: 210, flex: '0 0 210px', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        background: '#f9fafb',
        border: '1px solid #e5e7eb',
        borderTop: `3px solid ${accent}`,
        borderRadius: '6px 6px 0 0',
        padding: '7px 10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <Text strong style={{ fontSize: 11, color: '#374151' }}>
          {STAGE_LABELS[stage]}
        </Text>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', background: '#e5e7eb', borderRadius: 10, padding: '1px 7px' }}>
          {cards.length}
        </span>
      </div>

      {/* Drop zone */}
      <Droppable droppableId={stage}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            style={{
              flex: 1,
              minHeight: 120,
              padding: 8,
              background: snapshot.isDraggingOver ? '#f0f9ff' : '#f9fafb',
              border: '1px solid #e5e7eb',
              borderTop: 'none',
              borderRadius: '0 0 6px 6px',
              transition: 'background 0.15s',
            }}
          >
            {cards.map((r, index) => (
              <OnboardingCard key={r.id} record={r} index={index} stage={stage} />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
}

export default function OnboardingKanban({ records, onReload }) {
  const grouped = STAGES.reduce((acc, s) => {
    acc[s] = (records || []).filter(r => r.stage === s);
    return acc;
  }, {});

  const handleDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId) return;

    try {
      await api.put(`/onboarding/${draggableId}`, { stage: destination.droppableId });
    } finally {
      onReload();
    }
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 12, alignItems: 'flex-start' }}>
        {STAGES.map(stage => (
          <KanbanColumn key={stage} stage={stage} cards={grouped[stage] || []} />
        ))}
      </div>
    </DragDropContext>
  );
}
