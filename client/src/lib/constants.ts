export const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  AVAILABLE: { label: 'Available', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' },
  IN_USE: { label: 'In Use', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400' },
  ASSIGNED: { label: 'Assigned', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400' },
  UNDER_MAINTENANCE: { label: 'Under Maintenance', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400' },
  DAMAGED: { label: 'Damaged', color: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' },
  LOST: { label: 'Lost', color: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' },
  RETIRED: { label: 'Retired', color: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400' },
};

export const CATEGORY_LABELS: Record<string, string> = {
  REPEATER: 'Repeater',
  ROUTER: 'Router',
  SWITCH: 'Switch',
  ACCESS_POINT: 'Access Point',
  SERVER: 'Server',
  LAPTOP: 'Laptop',
  DESKTOP: 'Desktop',
  MONITOR: 'Monitor',
  PRINTER: 'Printer',
  OTHER: 'Other',
};

export const LOCATION_TYPE_LABELS: Record<string, string> = {
  WAREHOUSE: 'Warehouse',
  OFFICE: 'Office',
  FIELD: 'Field Location',
};

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  INVENTORY_MANAGER: 'Inventory Manager',
  TECHNICIAN: 'Technician',
  VIEWER: 'Viewer',
};

export const CHART_COLORS = ['#1e3a5f', '#3a74b5', '#5a91ca', '#8ab3dc', '#2b5d98', '#234b7b', '#112036', '#b8d0eb'];
