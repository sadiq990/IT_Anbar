import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Radio, Search, ChevronLeft, ChevronRight, Signal } from 'lucide-react';
import { api, Repeater } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { format } from 'date-fns';

export function Repeaters() {
  const [repeaters, setRepeaters] = useState<Repeater[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), limit: '15' };
    if (search) params.search = search;
    api.getRepeaters(params)
      .then((res) => {
        setRepeaters(res.repeaters);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [page]);

  const signalColor = (strength?: number) => {
    if (!strength) return 'text-gray-400';
    if (strength >= 80) return 'text-emerald-500';
    if (strength >= 50) return 'text-amber-500';
    return 'text-red-500';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
            <Radio className="h-7 w-7 text-maven-600" /> Repeaters
          </h1>
          <p className="text-gray-500">{total} repeater sites managed</p>
        </div>
      </div>

      <div className="glass-card p-4">
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); load(); }} className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by site code, installation site..."
              className="input-field pl-10"
            />
          </div>
          <button type="submit" className="btn-primary">Search</button>
        </form>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          <div className="col-span-full py-12 text-center text-gray-500">Loading...</div>
        ) : repeaters.length === 0 ? (
          <div className="col-span-full py-12 text-center text-gray-500">No repeaters found</div>
        ) : repeaters.map((r) => (
          <div
            key={r.id}
            onClick={() => navigate(`/repeaters/${r.id}`)}
            className="glass-card cursor-pointer p-6 transition-all hover:shadow-card-hover"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-sm font-medium text-maven-600">{r.siteCode}</p>
                <h3 className="mt-1 font-semibold text-gray-900 dark:text-white">{r.installationSite}</h3>
                <p className="mt-1 text-sm text-gray-500">{r.asset?.name}</p>
              </div>
              <div className={`flex items-center gap-1 ${signalColor(r.signalStrength)}`}>
                <Signal className="h-4 w-4" />
                <span className="text-sm font-bold">{r.signalStrength ?? '—'}%</span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {r.asset && <StatusBadge status={r.asset.status} />}
              <span className="text-xs text-gray-500">{r.coverageArea}</span>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
              <div className="text-xs text-gray-500">
                {r.assignedTechnician
                  ? `${r.assignedTechnician.firstName} ${r.assignedTechnician.lastName}`
                  : 'Unassigned'}
              </div>
              <div className="text-xs text-gray-400">
                {r.lastInspectionDate
                  ? `Inspected ${format(new Date(r.lastInspectionDate), 'MMM d, yyyy')}`
                  : 'No inspection'}
              </div>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary !px-3">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="btn-secondary !px-3">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
