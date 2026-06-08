import { STATUS_CONFIG } from '../lib/constants';

export function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] || { label: status, color: 'bg-gray-100 text-gray-600' };
  return <span className={`status-badge ${config.color}`}>{config.label}</span>;
}
