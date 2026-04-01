export const STAGES = {
  not_started: 'Not Started',
  documents_requested: 'Docs Requested',
  documents_received: 'Docs Received',
  details_loaded: 'Details Loaded',
  testing: 'Testing',
  migrated_active: 'Migrated & Active',
};

export const STAGE_COLOR = {
  not_started: 'default',
  documents_requested: 'warning',
  documents_received: 'processing',
  details_loaded: 'purple',
  testing: 'orange',
  migrated_active: 'success',
};

export const STAGE_ORDER = Object.keys(STAGES);

export const ALL_SERVICES = ['SMS', 'RCS', 'WABA'];
