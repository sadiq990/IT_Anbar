const API_BASE = '/api';

function getToken(): string | null {
  return localStorage.getItem('maven_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401) {
    localStorage.removeItem('maven_token');
    localStorage.removeItem('maven_user');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || 'Request failed');
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getMe: () => request<User>('/auth/me'),

  getDashboard: () => request<DashboardData>('/dashboard/stats'),

  globalSearch: (q: string) =>
    request<SearchResults>(`/dashboard/search?q=${encodeURIComponent(q)}`),

  getAssets: (params: Record<string, string>) =>
    request<PaginatedAssets>(`/assets?${new URLSearchParams(params)}`),

  getAsset: (id: string) => request<AssetDetail>(`/assets/${id}`),

  createAsset: (data: Partial<Asset>) =>
    request<Asset>('/assets', { method: 'POST', body: JSON.stringify(data) }),

  updateAsset: (id: string, data: Partial<Asset>) =>
    request<Asset>(`/assets/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  archiveAsset: (id: string) =>
    request<Asset>(`/assets/${id}/archive`, { method: 'POST' }),

  deleteAsset: (id: string) =>
    request<void>(`/assets/${id}`, { method: 'DELETE' }),

  transferAsset: (id: string, toLocationId: string, reason?: string) =>
    request<{ asset: Asset; transfer: TransferHistory }>(`/assets/${id}/transfer`, {
      method: 'POST',
      body: JSON.stringify({ toLocationId, reason }),
    }),

  getAssetQR: (id: string) =>
    request<{ qrCode: string; assetTag: string; serialNumber: string }>(`/assets/${id}/qr`),

  uploadPhotos: (id: string, files: FileList) => {
    const form = new FormData();
    Array.from(files).forEach((f) => form.append('photos', f));
    return request<AssetPhoto[]>(`/assets/${id}/photos`, { method: 'POST', body: form });
  },

  exportAssets: async () => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/assets/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'maven-inventory-assets.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  },

  getRepeaters: (params: Record<string, string>) =>
    request<PaginatedRepeaters>(`/repeaters?${new URLSearchParams(params)}`),

  getRepeater: (id: string) => request<RepeaterDetail>(`/repeaters/${id}`),

  createRepeater: (data: Partial<Repeater>) =>
    request<Repeater>('/repeaters', { method: 'POST', body: JSON.stringify(data) }),

  updateRepeater: (id: string, data: Partial<Repeater>) =>
    request<Repeater>(`/repeaters/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  addMaintenance: (id: string, data: { description: string; notes?: string }) =>
    request<MaintenanceRecord>(`/repeaters/${id}/maintenance`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getLocations: () => request<Location[]>('/locations'),

  getLocation: (id: string) => request<LocationDetail>(`/locations/${id}`),

  createLocation: (data: Partial<Location>) =>
    request<Location>('/locations', { method: 'POST', body: JSON.stringify(data) }),

  updateLocation: (id: string, data: Partial<Location>) =>
    request<Location>(`/locations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  getAuditLogs: (params: Record<string, string>) =>
    request<PaginatedAuditLogs>(`/audit?${new URLSearchParams(params)}`),

  getUsers: () => request<User[]>('/users'),

  getTechnicians: () => request<User[]>('/users/technicians'),
};

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  avatarUrl?: string;
}

export interface Location {
  id: string;
  name: string;
  code: string;
  type: string;
  address?: string;
  city?: string;
  country?: string;
  description?: string;
  isActive: boolean;
  _count?: { assets: number };
}

export interface Asset {
  id: string;
  name: string;
  brand: string;
  model: string;
  assetTag: string;
  serialNumber: string;
  category: string;
  status: string;
  purchaseDate?: string;
  warrantyDate?: string;
  supplier?: string;
  notes?: string;
  isArchived: boolean;
  qrCodeData?: string;
  locationId: string;
  assignedToId?: string;
  location?: Location;
  assignedTo?: User;
  photos?: AssetPhoto[];
  repeater?: Repeater;
  createdAt: string;
  updatedAt: string;
}

export interface AssetPhoto {
  id: string;
  url: string;
  filename: string;
}

export interface Repeater {
  id: string;
  assetId: string;
  signalStrength?: number;
  installationSite: string;
  coverageArea?: string;
  siteCode: string;
  lastInspectionDate?: string;
  assignedTechnicianId?: string;
  asset?: Asset;
  assignedTechnician?: User;
  maintenanceHistory?: MaintenanceRecord[];
}

export interface MaintenanceRecord {
  id: string;
  description: string;
  notes?: string;
  performedAt: string;
  technician?: User;
}

export interface TransferHistory {
  id: string;
  fromLocation?: Location;
  toLocation: Location;
  reason?: string;
  transferredAt: string;
  transferredBy?: string;
}

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: string;
  createdAt: string;
  user?: User;
  asset?: { name: string; assetTag: string };
}

export interface DashboardData {
  kpis: {
    total: number;
    available: number;
    assigned: number;
    underRepair: number;
    retired: number;
  };
  charts: {
    byCategory: { name: string; value: number }[];
    byLocation: { name: string; value: number }[];
    byStatus: { name: string; value: number }[];
  };
  recentActivity: AuditLog[];
}

export interface SearchResults {
  assets: Asset[];
  repeaters: Repeater[];
  locations: Location[];
}

export interface PaginatedAssets {
  assets: Asset[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedRepeaters {
  repeaters: Repeater[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedAuditLogs {
  logs: AuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AssetDetail extends Asset {
  transferHistory: TransferHistory[];
  changeHistory: { id: string; field: string; oldValue?: string; newValue?: string; changedBy?: string; changedAt: string }[];
}

export interface RepeaterDetail extends Repeater {
  maintenanceHistory: MaintenanceRecord[];
}

export interface LocationDetail extends Location {
  assets: Asset[];
  transferHistory: (TransferHistory & { asset: { name: string; assetTag: string } })[];
}
