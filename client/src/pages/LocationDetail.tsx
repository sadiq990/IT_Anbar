import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Package } from 'lucide-react';
import { format } from 'date-fns';
import { api, LocationDetail as LocationDetailType } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { LOCATION_TYPE_LABELS, CATEGORY_LABELS } from '../lib/constants';

export function LocationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [location, setLocation] = useState<LocationDetailType | null>(null);

  useEffect(() => {
    if (!id) return;
    api.getLocation(id).then(setLocation).catch(() => navigate('/locations'));
  }, [id]);

  if (!location) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-maven-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/locations')} className="btn-secondary !px-3">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <p className="text-sm text-gray-500">{LOCATION_TYPE_LABELS[location.type]}</p>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{location.name}</h1>
          <p className="font-mono text-sm text-maven-600">{location.code}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card p-6">
          <h3 className="mb-4 font-semibold">Location Info</h3>
          <dl className="space-y-3 text-sm">
            {location.address && <div><dt className="text-gray-500">Address</dt><dd>{location.address}</dd></div>}
            {location.city && <div><dt className="text-gray-500">City</dt><dd>{location.city}</dd></div>}
            <div><dt className="text-gray-500">Country</dt><dd>{location.country}</dd></div>
            {location.description && <div><dt className="text-gray-500">Description</dt><dd>{location.description}</dd></div>}
            <div><dt className="text-gray-500">Total Assets</dt><dd className="text-2xl font-bold text-maven-600">{location._count?.assets ?? location.assets.length}</dd></div>
          </dl>
        </div>

        <div className="glass-card p-6 lg:col-span-2">
          <h3 className="mb-4 flex items-center gap-2 font-semibold">
            <Package className="h-5 w-5 text-maven-600" /> Assets at this Location
          </h3>
          {location.assets.length === 0 ? (
            <p className="text-sm text-gray-500">No assets at this location</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="px-3 py-2 text-left font-medium text-gray-500">Tag</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-500">Name</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-500">Category</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {location.assets.map((a) => (
                    <tr
                      key={a.id}
                      onClick={() => navigate(`/assets/${a.id}`)}
                      className="cursor-pointer border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/30"
                    >
                      <td className="px-3 py-2 font-mono text-xs text-maven-600">{a.assetTag}</td>
                      <td className="px-3 py-2">{a.name}</td>
                      <td className="px-3 py-2 text-gray-500">{CATEGORY_LABELS[a.category]}</td>
                      <td className="px-3 py-2"><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {location.transferHistory.length > 0 && (
        <div className="glass-card p-6">
          <h3 className="mb-4 font-semibold">Recent Transfers</h3>
          <div className="space-y-3">
            {location.transferHistory.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl border border-gray-100 p-3 dark:border-gray-800">
                <div>
                  <p className="text-sm font-medium">{t.asset.name} ({t.asset.assetTag})</p>
                  <p className="text-xs text-gray-500">
                    {t.fromLocation?.name || 'Unknown'} → {t.toLocation.name}
                  </p>
                </div>
                <span className="text-xs text-gray-400">{format(new Date(t.transferredAt), 'MMM d, yyyy')}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
