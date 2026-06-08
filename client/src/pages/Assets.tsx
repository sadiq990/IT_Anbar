import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Search, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { api, Asset, Location } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/Modal';
import { CATEGORY_LABELS, STATUS_CONFIG } from '../lib/constants';
import { useAuthStore } from '../store/authStore';

const categories = Object.keys(CATEGORY_LABELS);
const statuses = Object.keys(STATUS_CONFIG);

export function Assets() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    name: '', brand: '', model: '', assetTag: '', serialNumber: '',
    category: 'ROUTER', status: 'AVAILABLE', locationId: '', supplier: '', notes: '',
    purchaseDate: '', warrantyDate: '',
  });
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const canWrite = user && ['SUPER_ADMIN', 'INVENTORY_MANAGER', 'TECHNICIAN'].includes(user.role);
  const canExport = user && ['SUPER_ADMIN', 'INVENTORY_MANAGER'].includes(user.role);

  const loadAssets = () => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), limit: '15' };
    if (search) params.search = search;
    if (statusFilter) params.status = statusFilter;
    if (categoryFilter) params.category = categoryFilter;
    if (locationFilter) params.locationId = locationFilter;

    api.getAssets(params)
      .then((res) => {
        setAssets(res.assets);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api.getLocations().then(setLocations);
  }, []);

  useEffect(() => {
    loadAssets();
  }, [page, statusFilter, categoryFilter, locationFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadAssets();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createAsset(form);
      setShowModal(false);
      setForm({
        name: '', brand: '', model: '', assetTag: '', serialNumber: '',
        category: 'ROUTER', status: 'AVAILABLE', locationId: '', supplier: '', notes: '',
        purchaseDate: '', warrantyDate: '',
      });
      loadAssets();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create asset');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Assets</h1>
          <p className="text-gray-500">{total} devices in inventory</p>
        </div>
        <div className="flex gap-2">
          {canExport && (
            <button onClick={() => api.exportAssets()} className="btn-secondary">
              <Download className="h-4 w-4" /> Export Excel
            </button>
          )}
          {canWrite && (
            <button onClick={() => setShowModal(true)} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Asset
            </button>
          )}
        </div>
      </div>

      <div className="glass-card p-4">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, tag, serial..."
              className="input-field pl-10"
            />
          </div>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="input-field w-auto">
            <option value="">All Statuses</option>
            {statuses.map((s) => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
          </select>
          <select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }} className="input-field w-auto">
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
          </select>
          <select value={locationFilter} onChange={(e) => { setLocationFilter(e.target.value); setPage(1); }} className="input-field w-auto">
            <option value="">All Locations</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <button type="submit" className="btn-primary">Search</button>
        </form>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/80 dark:border-gray-700 dark:bg-gray-800/50">
                <th className="px-4 py-3 text-left font-medium text-gray-500">Asset Tag</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Name</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Category</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Location</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Brand / Model</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-500">Loading...</td></tr>
              ) : assets.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-500">No assets found</td></tr>
              ) : assets.map((asset) => (
                <tr key={asset.id} className="border-b border-gray-100 transition-colors hover:bg-gray-50/50 dark:border-gray-800 dark:hover:bg-gray-800/30">
                  <td className="px-4 py-3 font-mono text-xs font-medium text-maven-700 dark:text-maven-400">{asset.assetTag}</td>
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{asset.name}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{CATEGORY_LABELS[asset.category]}</td>
                  <td className="px-4 py-3"><StatusBadge status={asset.status} /></td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{asset.location?.name}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{asset.brand} {asset.model}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => navigate(`/assets/${asset.id}`)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-maven-600 dark:hover:bg-gray-800">
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 dark:border-gray-700">
          <p className="text-sm text-gray-500">Page {page} of {totalPages}</p>
          <div className="flex gap-1">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary !px-3 !py-2 disabled:opacity-40">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="btn-secondary !px-3 !py-2 disabled:opacity-40">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add New Asset" size="lg">
        <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
          {[
            { key: 'name', label: 'Device Name', required: true },
            { key: 'brand', label: 'Brand', required: true },
            { key: 'model', label: 'Model', required: true },
            { key: 'assetTag', label: 'Asset Tag', required: true },
            { key: 'serialNumber', label: 'Serial Number', required: true },
            { key: 'supplier', label: 'Supplier' },
            { key: 'purchaseDate', label: 'Purchase Date', type: 'date' },
            { key: 'warrantyDate', label: 'Warranty Date', type: 'date' },
          ].map(({ key, label, required, type }) => (
            <div key={key}>
              <label className="mb-1 block text-sm font-medium">{label}</label>
              <input
                type={type || 'text'}
                required={required}
                value={form[key as keyof typeof form]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="input-field"
              />
            </div>
          ))}
          <div>
            <label className="mb-1 block text-sm font-medium">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
              {categories.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Location</label>
            <select required value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value })} className="input-field">
              <option value="">Select location</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium">Notes</label>
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field" rows={3} />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Asset</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
