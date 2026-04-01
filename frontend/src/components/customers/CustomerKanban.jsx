import React from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Typography } from 'antd';
import { SERVICE_COLOR } from '../../shared/constants';
import api from '../../api';

const { Text } = Typography;

const COLUMNS    = ['onboarding', 'active', 'inactive', 'suspended'];
const COL_LABELS = { onboarding: 'Onboarding', active: 'Active', inactive: 'Inactive', suspended: 'Suspended' };

// Subtle status dot colors only — no background floods
const STATUS_DOT = {
  onboarding: '#f59e0b',
  active:     '#10b981',
  inactive:   '#9ca3af',
  suspended:  '#ef4444',
};

function healthLabel(score) {
  if (score >= 70) return { label: 'Good',  color: '#166534', bg: '#dcfce7' };
  if (score >= 40) return { label: 'Fair',  color: '#92400e', bg: '#fef3c7' };
  return              { label: 'Risk',  color: '#991b1b', bg: '#fee2e2' };
}

function CustomerCard({ customer, index, col }) {
  const c = customer;
  const health = healthLabel(c.health_score ?? 0);

  return (
    <Draggable draggableId={String(c.id)} index={index}>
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
            borderLeft: `3px solid ${STATUS_DOT[col]}`,
            borderRadius: 6,
            padding: '9px 11px',
            boxShadow: snapshot.isDragging ? '0 4px 12px rgba(0,0,0,0.12)' : '0 1px 2px rgba(0,0,0,0.05)',
            cursor: 'grab',
          }}>
            {/* Row 1: name + health */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
              <Text strong style={{ fontSize: 12, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, marginRight: 6 }}>
                {c.company_name}
              </Text>
              <span style={{ fontSize: 10, fontWeight: 600, color: health.color, background: health.bg, borderRadius: 3, padding: '1px 6px', flexShrink: 0 }}>
                {health.label}
              </span>
            </div>

            {/* Row 2: services */}
            {(c.services || []).length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginBottom: 5 }}>
                {(c.services || []).map(s => (
                  <span key={s} style={{
                    fontSize: 10, fontWeight: 600,
                    color: '#374151',
                    background: '#f3f4f6',
                    border: '1px solid #d1d5db',
                    borderRadius: 3,
                    padding: '1px 5px',
                  }}>
                    {s}
                  </span>
                ))}
              </div>
            )}

            {/* Row 3: balance + ID */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: '#374151', fontWeight: 600 }}>
                ₹{Number(c.current_balance || 0).toLocaleString('en-IN')}
              </Text>
              <Text type="secondary" style={{ fontSize: 10 }}>{c.cust_id || c.customer_id}</Text>
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}

function KanbanColumn({ col, cards }) {
  return (
    <div style={{ minWidth: 230, flex: 1, display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        background: '#f9fafb',
        border: '1px solid #e5e7eb',
        borderRadius: '6px 6px 0 0',
        padding: '8px 12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: STATUS_DOT[col], display: 'inline-block', flexShrink: 0 }} />
          <Text strong style={{ fontSize: 12, color: '#374151' }}>{COL_LABELS[col]}</Text>
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', background: '#e5e7eb', borderRadius: 10, padding: '1px 8px' }}>
          {cards.length}
        </span>
      </div>

      {/* Drop zone */}
      <Droppable droppableId={col}>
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
            {cards.map((c, index) => (
              <CustomerCard key={c.id} customer={c} index={index} col={col} />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
}

export default function CustomerKanban({ customers, onReload }) {
  const grouped = COLUMNS.reduce((acc, col) => {
    acc[col] = (customers || []).filter(c => c.status === col);
    return acc;
  }, {});

  const handleDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId) return;

    try {
      await api.put('/customers/bulk', {
        ids: [draggableId],
        action: 'status',
        value: destination.droppableId,
      });
    } finally {
      onReload();
    }
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8, alignItems: 'flex-start' }}>
        {COLUMNS.map(col => (
          <KanbanColumn key={col} col={col} cards={grouped[col] || []} />
        ))}
      </div>
    </DragDropContext>
  );
}
