import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, QrCode, Printer, Archive, Upload, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import { api, AssetDetail as AssetDetailType, Location } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/Modal';
import { CATEGORY_LABELS, STATUS_CONFIG } from '../lib/constants';
import { useAuthStore } from '../store/authStore';

export function AssetDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [asset, setAsset] = useState<AssetDetailType | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [transferLocation, setTransferLocation] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const user = useAuthStore((s) => s.user);
  const canWrite = user && ['SUPER_ADMIN', 'INVENTORY_MANAGER', 'TECHNICIAN'].includes(user.role);

  const load = () => {
    if (!id) return;
    api.getAsset(id).then(setAsset).catch(() => navigate('/assets'));
  };

  useEffect(() => {
    load();
    api.getLocations().then(setLocations);
  }, [id]);

  const handleQR = async () => {
    if (!id) return;
    const data = await api.getAssetQR(id);
    setQrCode(data.qrCode);
    setShowQR(true);
  };

  const handlePrintQR = () => {
    const win = window.open('', '_blank');
    if (win && qrCode && asset) {
      win.document.write(`
        <html><head><title>QR - ${asset.assetTag}</title></head>
        <body style="text-align:center;font-family:sans-serif;padding:40px">
          <h2>${asset.name}</h2>
          <p>${asset.assetTag} | ${asset.serialNumber}</p>
          <img src="${qrCode}" width="300" />
          <script>window.onload=()=>{window.print()}</script>
        </body></html>
      `);
    }
  };

  const handleTransfer = async () => {
    if (!id || !transferLocation) return;
    await api.transferAsset(id, transferLocation, transferReason);
    setShowTransfer(false);
    load();
  };

  const handleArchive = async () => {
    if (!id || !confirm('Archive this asset?')) return;
    await api.archiveAsset(id);
    navigate('/assets');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!id || !e.target.files?.length) return;
    await api.uploadPhotos(id, e.target.files);
    load();
  };

  if (!asset) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-maven-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center gap-4">
        <button onClick={() => navigate('/assets')} className="btn-secondary !px-3">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{asset.name}</h1>
            <StatusBadge status={asset.status} />
          </div>
          <p className="font-mono text-sm text-maven-600">{asset.assetTag}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleQR} className="btn-secondary"><QrCode className="h-4 w-4" /> QR Code</button>
          {canWrite && (
            <>
              <button onClick={() => setShowTransfer(true)} className="btn-secondary"><MapPin className="h-4 w-4" /> Transfer</button>
              <label className="btn-secondary cursor-pointer">
                <Upload className="h-4 w-4" /> Photos
                <input type="file" multiple accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
              <button onClick={handleArchive} className="btn-secondary text-amber-600"><Archive className="h-4 w-4" /> Archive</button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card p-6 lg:col-span-2">
          <h3 className="mb-4 font-semibold">Device Information</h3>
          <dl className="grid gap-4 sm:grid-cols-2">
            {[
              ['Brand', asset.brand],
              ['Model', asset.model],
              ['Serial Number', asset.serialNumber],
              ['Category', CATEGORY_LABELS[asset.category]],
              ['Status', STATUS_CONFIG[asset.status]?.label],
              ['Location', asset.location?.name],
              ['Supplier', asset.supplier || '—'],
              ['Assigned To', asset.assignedTo ? `${asset.assignedTo.firstName} ${asset.assignedTo.lastName}` : '—'],
              ['Purchase Date', asset.purchaseDate ? format(new Date(asset.purchaseDate), 'MMM d, yyyy') : '—'],
              ['Warranty Date', asset.warrantyDate ? format(new Date(asset.warrantyDate), 'MMM d, yyyy') : '—'],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium text-gray-500">{label}</dt>
                <dd className="mt-0.5 text-sm text-gray-900 dark:text-white">{value}</dd>
              </div>
            ))}
          </dl>
          {asset.notes && (
            <div className="mt-4 border-t border-gray-200 pt-4 dark:border-gray-700">
              <dt className="text-xs font-medium text-gray-500">Notes</dt>
              <dd className="mt-1 text-sm text-gray-700 dark:text-gray-300">{asset.notes}</dd>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {asset.photos && asset.photos.length > 0 && (
            <div className="glass-card p-6">
              <h3 className="mb-3 font-semibold">Photos</h3>
              <div className="grid grid-cols-2 gap-2">
                {asset.photos.map((p) => (
                  <img key={p.id} src={p.url} alt="" className="aspect-square rounded-xl object-cover" />
                ))}
              </div>
            </div>
          )}

          {asset.repeater && (
            <div className="glass-card p-6">
              <h3 className="mb-3 font-semibold">Repeater Info</h3>
              <dl className="space-y-2 text-sm">
                <div><dt className="text-gray-500">Site Code</dt><dd className="font-medium">{asset.repeater.siteCode}</dd></div>
                <div><dt className="text-gray-500">Signal Strength</dt><dd className="font-medium">{asset.repeater.signalStrength}%</dd></div>
                <div><dt className="text-gray-500">Installation Site</dt><dd>{asset.repeater.installationSite}</dd></div>
              </dl>
              <button onClick={() => navigate(`/repeaters/${asset.repeater!.id}`)} className="btn-secondary mt-4 w-full text-sm">
                View Repeater Details
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card p-6">
          <h3 className="mb-4 font-semibold">Transfer History</h3>
          {asset.transferHistory.length === 0 ? (
            <p className="text-sm text-gray-500">No transfers recorded</p>
          ) : (
            <div className="space-y-3">
              {asset.transferHistory.map((t) => (
                <div key={t.id} className="rounded-xl border border-gray-100 p-3 dark:border-gray-800">
                  <p className="text-sm">
                    {t.fromLocation?.name || 'Unknown'} → <span className="font-medium">{t.toLocation.name}</span>
                  </p>
                  {t.reason && <p className="mt-1 text-xs text-gray-500">{t.reason}</p>}
                  <p className="mt-1 text-xs text-gray-400">{format(new Date(t.transferredAt), 'MMM d, yyyy')}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card p-6">
          <h3 className="mb-4 font-semibold">Change History</h3>
          {asset.changeHistory.length === 0 ? (
            <p className="text-sm text-gray-500">No changes recorded</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {asset.changeHistory.map((c) => (
                <div key={c.id} className="text-sm">
                  <span className="font-medium">{c.field}</span>: {c.oldValue || '—'} → {c.newValue || '—'}
                  <span className="ml-2 text-xs text-gray-400">{format(new Date(c.changedAt), 'MMM d, yyyy')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={showQR} onClose={() => setShowQR(false)} title="Asset QR Code">
        {qrCode && (
          <div className="text-center">
            <img src={qrCode} alt="QR Code" className="mx-auto rounded-xl" />
            <p className="mt-4 font-mono text-sm">{asset.assetTag}</p>
            <button onClick={handlePrintQR} className="btn-primary mt-4"><Printer className="h-4 w-4" /> Print QR Code</button>
          </div>
        )}
      </Modal>

      <Modal isOpen={showTransfer} onClose={() => setShowTransfer(false)} title="Transfer Asset">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Destination Location</label>
            <select value={transferLocation} onChange={(e) => setTransferLocation(e.target.value)} className="input-field">
              <option value="">Select location</option>
              {locations.filter((l) => l.id !== asset.locationId).map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Reason</label>
            <textarea value={transferReason} onChange={(e) => setTransferReason(e.target.value)} className="input-field" rows={3} />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowTransfer(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleTransfer} className="btn-primary">Transfer</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
