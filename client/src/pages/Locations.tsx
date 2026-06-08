import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Warehouse, Building2, Mountain, Package, Eye } from 'lucide-react';
import { api, Location } from '../lib/api';
import { LOCATION_TYPE_LABELS } from '../lib/constants';

const typeIcons: Record<string, typeof MapPin> = {
  WAREHOUSE: Warehouse,
  OFFICE: Building2,
  FIELD: Mountain,
};

const typeColors: Record<string, string> = {
  WAREHOUSE: 'from-blue-500 to-blue-600',
  OFFICE: 'from-indigo-500 to-indigo-600',
  FIELD: 'from-emerald-500 to-emerald-600',
};

export function Locations() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.getLocations()
      .then(setLocations)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-maven-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
          <MapPin className="h-7 w-7 text-maven-600" /> Locations
        </h1>
        <p className="text-gray-500">Warehouses, offices, and field sites</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {locations.map((loc) => {
          const Icon = typeIcons[loc.type] || MapPin;
          return (
            <div
              key={loc.id}
              onClick={() => navigate(`/locations/${loc.id}`)}
              className="glass-card group cursor-pointer overflow-hidden transition-all hover:shadow-card-hover"
            >
              <div className={`h-1.5 bg-gradient-to-r ${typeColors[loc.type] || 'from-gray-400 to-gray-500'}`} />
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div className={`rounded-xl bg-gradient-to-br p-3 text-white ${typeColors[loc.type]}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                    {LOCATION_TYPE_LABELS[loc.type]}
                  </span>
                </div>
                <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">{loc.name}</h3>
                <p className="font-mono text-xs text-maven-600">{loc.code}</p>
                {(loc.address || loc.city) && (
                  <p className="mt-2 text-sm text-gray-500">{[loc.address, loc.city].filter(Boolean).join(', ')}</p>
                )}
                <div className="mt-4 flex items-center gap-4 border-t border-gray-100 pt-4 dark:border-gray-800">
                  <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
                    <Package className="h-4 w-4" />
                    {loc._count?.assets ?? 0} assets
                  </div>
                  <button className="ml-auto rounded-lg p-1.5 text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-gray-100 hover:text-maven-600 dark:hover:bg-gray-800">
                    <Eye className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
