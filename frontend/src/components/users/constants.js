export const ROLE_META = {
  admin:          { label: 'Administrator',  color: 'purple', dept: 'Management' },
  accounts_staff: { label: 'Accounts Staff', color: 'blue',   dept: 'Finance'    },
  support_staff:  { label: 'Support Staff',  color: 'cyan',   dept: 'Operations' },
  sales_rep:      { label: 'Sales Rep',      color: 'orange', dept: 'Sales'      },
};

/* Module groups for permissions UI */
export const MODULE_GROUPS = [
  {
    key: 'core',
    label: 'Core',
    color: '#1e3a5f',
    modules: [
      { key: 'dashboard',  label: 'Dashboard'  },
      { key: 'customers',  label: 'Customers'  },
      { key: 'alerts',     label: 'Alerts'     },
    ],
  },
  {
    key: 'operations',
    label: 'Operations',
    color: '#1e3a5f',
    modules: [
      { key: 'onboarding', label: 'Onboarding' },
      { key: 'migration',  label: 'Migration'  },
      { key: 'financial',  label: 'Financial'  },
      { key: 'accounting', label: 'Accounting' },
    ],
  },
  {
    key: 'admin',
    label: 'Administration',
    color: '#1e3a5f',
    modules: [
      { key: 'reports',    label: 'Reports'    },
      { key: 'users',      label: 'Users'      },
      { key: 'vendors',    label: 'Vendors'    },
    ],
  },
];

export const ALL_MODULES = [
  'dashboard','customers','alerts',
  'onboarding','migration','financial','accounting',
  'reports','users','vendors',
];

export const TOTAL_PERMISSIONS = ALL_MODULES.length * 4; // 10 × 4 = 40

/* Default CRUD permissions per role */
export const DEFAULT_PERMISSIONS = {
  admin: Object.fromEntries(ALL_MODULES.map(m => [m, { can_view:true,  can_create:true,  can_edit:true,  can_delete:true  }])),
  accounts_staff: {
    dashboard:  { can_view:true,  can_create:false, can_edit:false, can_delete:false },
    customers:  { can_view:true,  can_create:true,  can_edit:true,  can_delete:false },
    alerts:     { can_view:true,  can_create:false, can_edit:false, can_delete:false },
    onboarding: { can_view:true,  can_create:true,  can_edit:true,  can_delete:false },
    migration:  { can_view:true,  can_create:true,  can_edit:true,  can_delete:false },
    financial:  { can_view:true,  can_create:true,  can_edit:true,  can_delete:false },
    accounting: { can_view:true,  can_create:true,  can_edit:true,  can_delete:false },
    reports:    { can_view:false, can_create:false, can_edit:false, can_delete:false },
    users:      { can_view:false, can_create:false, can_edit:false, can_delete:false },
    vendors:    { can_view:false, can_create:false, can_edit:false, can_delete:false },
  },
  support_staff: {
    dashboard:  { can_view:true,  can_create:false, can_edit:false, can_delete:false },
    customers:  { can_view:true,  can_create:false, can_edit:false, can_delete:false },
    alerts:     { can_view:true,  can_create:false, can_edit:false, can_delete:false },
    onboarding: { can_view:true,  can_create:true,  can_edit:true,  can_delete:false },
    migration:  { can_view:true,  can_create:true,  can_edit:true,  can_delete:false },
    financial:  { can_view:false, can_create:false, can_edit:false, can_delete:false },
    accounting: { can_view:false, can_create:false, can_edit:false, can_delete:false },
    reports:    { can_view:false, can_create:false, can_edit:false, can_delete:false },
    users:      { can_view:false, can_create:false, can_edit:false, can_delete:false },
    vendors:    { can_view:false, can_create:false, can_edit:false, can_delete:false },
  },
  sales_rep: {
    dashboard:  { can_view:true,  can_create:false, can_edit:false, can_delete:false },
    customers:  { can_view:true,  can_create:false, can_edit:false, can_delete:false },
    alerts:     { can_view:true,  can_create:false, can_edit:false, can_delete:false },
    onboarding: { can_view:false, can_create:false, can_edit:false, can_delete:false },
    migration:  { can_view:false, can_create:false, can_edit:false, can_delete:false },
    financial:  { can_view:false, can_create:false, can_edit:false, can_delete:false },
    accounting: { can_view:false, can_create:false, can_edit:false, can_delete:false },
    reports:    { can_view:false, can_create:false, can_edit:false, can_delete:false },
    users:      { can_view:false, can_create:false, can_edit:false, can_delete:false },
    vendors:    { can_view:false, can_create:false, can_edit:false, can_delete:false },
  },
};

export function emptyPermissions() {
  return Object.fromEntries(
    ALL_MODULES.map(m => [m, { can_view:false, can_create:false, can_edit:false, can_delete:false }])
  );
}
