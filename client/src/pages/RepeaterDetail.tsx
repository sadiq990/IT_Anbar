import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Signal, Wrench, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { api, RepeaterDetail as RepeaterDetailType } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/Modal';
import { useAuthStore } from '../store/authStore';

export function RepeaterDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [repeater, setRepeater] = useState<RepeaterDetailType | null>(null);
  const [showMaintenance, setShowMaintenance] = useState(false);
  const [maintForm, setMaintForm] = useState({ description: '', notes: '' });
  const user = useAuthStore((s) => s.user);
  const canWrite = user && ['SUPER_ADMIN', 'INVENTORY_MANAGER', 'TECHNICIAN'].includes(user.role);

  const load = () => {
    if (!id) return;
    api.getRepeater(id).then(setRepeater).catch(() => navigate('/repeaters'));
  };

  useEffect(() => { load(); }, [id]);

  const handleAddMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    await api.addMaintenance(id, maintForm);
    setShowMaintenance(false);
    setMaintForm({ description: '', notes: '' });
    load();
  };

  if (!repeater) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-maven-600 border-t-transparent" />
      </div>
    );
  }

  const signalWidth = repeater.signalStrength ?? 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center gap-4">
        <button onClick={() => navigate('/repeaters')} className="btn-secondary !px-3">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex-1">
          <p className="font-mono text-sm text-maven-600">{repeater.siteCode}</p>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{repeater.installationSite}</h1>
        </div>
        {canWrite && (
          <button onClick={() => setShowMaintenance(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Maintenance
          </button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 text-maven-600">
            <Signal className="h-5 w-5" />
            <h3 className="font-semibold">Signal Strength</h3>
          </div>
          <div className="mt-4">
            <div className="flex items-end justify-between">
              <span className="text-4xl font-bold text-gray-900 dark:text-white">{signalWidth}%</span>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-maven-600 to-maven-400 transition-all"
                style={{ width: `${signalWidth}%` }}
              />
            </div>
          </div>
        </div>

        <div className="glass-card p-6 lg:col-span-2">
          <h3 className="mb-4 font-semibold">Site Details</h3>
          <dl className="grid gap-4 sm:grid-cols-2">
            {[
              ['Asset', repeater.asset?.name],
              ['Asset Tag', repeater.asset?.assetTag],
              ['Coverage Area', repeater.coverageArea || '—'],
              ['Location', repeater.asset?.location?.name],
              ['Technician', repeater.assignedTechnician
                ? `${repeater.assignedTechnician.firstName} ${repeater.assignedTechnician.lastName}`
                : '—'],
              ['Last Inspection', repeater.lastInspectionDate
                ? format(new Date(repeater.lastInspectionDate), 'MMM d, yyyy')
                : '—'],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium text-gray-500">{label}</dt>
                <dd className="mt-0.5 text-sm text-gray-900 dark:text-white">{value}</dd>
              </div>
            ))}
          </dl>
          {repeater.asset && (
            <div className="mt-4 flex items-center gap-2">
              <StatusBadge status={repeater.asset.status} />
              <button onClick={() => navigate(`/assets/${repeater.asset!.id}`)} className="text-sm text-maven-600 hover:underline">
                View Asset →
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="glass-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Wrench className="h-5 w-5 text-maven-600" />
          <h3 className="font-semibold">Maintenance History</h3>
        </div>
        {repeater.maintenanceHistory.length === 0 ? (
          <p className="text-sm text-gray-500">No maintenance records</p>
        ) : (
          <div className="space-y-4">
            {repeater.maintenanceHistory.map((m) => (
              <div key={m.id} className="flex gap-4 rounded-xl border border-gray-100 p-4 dark:border-gray-800">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-maven-100 text-maven-700 dark:bg-maven-900/50">
                  <Wrench className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{m.description}</p>
                  {m.notes && <p className="mt-1 text-sm text-gray-500">{m.notes}</p>}
                  <p className="mt-2 text-xs text-gray-400">
                    {m.technician ? `${m.technician.firstName} ${m.technician.lastName} · ` : ''}
                    {format(new Date(m.performedAt), 'MMM d, yyyy HH:mm')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={showMaintenance} onClose={() => setShowMaintenance(false)} title="Add Maintenance Record">
        <form onSubmit={handleAddMaintenance} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <input
              required
              value={maintForm.description}
              onChange={(e) => setMaintForm({ ...maintForm, description: e.target.value })}
              className="input-field"
              placeholder="e.g. Antenna alignment adjustment"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Notes</label>
            <textarea
              value={maintForm.notes}
              onChange={(e) => setMaintForm({ ...maintForm, notes: e.target.value })}
              className="input-field"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowMaintenance(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Record</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
