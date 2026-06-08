import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Package, Radio, MapPin, Loader2 } from 'lucide-react';
import { api, SearchResults } from '../lib/api';
import { CATEGORY_LABELS } from '../lib/constants';

export function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.length < 2) {
      setResults(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.globalSearch(query);
        setResults(data);
        setIsOpen(true);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const hasResults = results && (results.assets.length || results.repeaters.length || results.locations.length);

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.length >= 2 && setIsOpen(true)}
          placeholder="Search assets, repeaters, locations..."
          className="input-field pl-10 pr-10"
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setResults(null); setIsOpen(false); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
          </button>
        )}
      </div>

      {isOpen && query.length >= 2 && (
        <div className="absolute top-full z-50 mt-2 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-premium dark:border-gray-700 dark:bg-gray-900">
          {!hasResults && !loading && (
            <p className="p-4 text-sm text-gray-500">No results found</p>
          )}
          {results?.assets.map((a) => (
            <button
              key={a.id}
              onClick={() => { navigate(`/assets/${a.id}`); setIsOpen(false); setQuery(''); }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <Package className="h-4 w-4 text-maven-600" />
              <div>
                <p className="text-sm font-medium">{a.name}</p>
                <p className="text-xs text-gray-500">{a.assetTag} · {CATEGORY_LABELS[a.category]}</p>
              </div>
            </button>
          ))}
          {results?.repeaters.map((r) => (
            <button
              key={r.id}
              onClick={() => { navigate(`/repeaters/${r.id}`); setIsOpen(false); setQuery(''); }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <Radio className="h-4 w-4 text-maven-600" />
              <div>
                <p className="text-sm font-medium">{r.siteCode}</p>
                <p className="text-xs text-gray-500">{r.installationSite}</p>
              </div>
            </button>
          ))}
          {results?.locations.map((l) => (
            <button
              key={l.id}
              onClick={() => { navigate(`/locations/${l.id}`); setIsOpen(false); setQuery(''); }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <MapPin className="h-4 w-4 text-maven-600" />
              <div>
                <p className="text-sm font-medium">{l.name}</p>
                <p className="text-xs text-gray-500">{l.code}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
