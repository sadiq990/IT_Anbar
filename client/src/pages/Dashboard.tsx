import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Package,
  CheckCircle,
  UserCheck,
  Wrench,
  Archive,
  Activity,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { formatDistanceToNow } from 'date-fns';
import { api, DashboardData } from '../lib/api';
import { KPICard } from '../components/KPICard';
import { CHART_COLORS, CATEGORY_LABELS, STATUS_CONFIG } from '../lib/constants';

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getDashboard()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-maven-600 border-t-transparent" />
      </div>
    );
  }

  if (!data) return <p className="text-gray-500">Failed to load dashboard</p>;

  const categoryData = data.charts.byCategory.map((c) => ({
    name: CATEGORY_LABELS[c.name] || c.name,
    value: c.value,
  }));

  const statusData = data.charts.byStatus.map((s) => ({
    name: STATUS_CONFIG[s.name]?.label || s.name,
    value: s.value,
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-gray-500">Overview of your IT asset inventory</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KPICard title="Total Assets" value={data.kpis.total} icon={Package} color="blue" delay={0} />
        <KPICard title="Available" value={data.kpis.available} icon={CheckCircle} color="green" delay={0.05} />
        <KPICard title="Assigned" value={data.kpis.assigned} icon={UserCheck} color="purple" delay={0.1} />
        <KPICard title="Under Repair" value={data.kpis.underRepair} icon={Wrench} color="amber" delay={0.15} />
        <KPICard title="Retired" value={data.kpis.retired} icon={Archive} color="slate" delay={0.2} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="glass-card p-6 lg:col-span-1"
        >
          <h3 className="mb-4 font-semibold text-gray-900 dark:text-white">By Category</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={3}
                dataKey="value"
              >
                {categoryData.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6 lg:col-span-1"
        >
          <h3 className="mb-4 font-semibold text-gray-900 dark:text-white">By Location</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.charts.byLocation} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis type="number" />
              <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#3a74b5" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="glass-card p-6 lg:col-span-1"
        >
          <h3 className="mb-4 font-semibold text-gray-900 dark:text-white">By Status</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={statusData}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-25} textAnchor="end" height={60} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#1e3a5f" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass-card p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5 text-maven-600" />
          <h3 className="font-semibold text-gray-900 dark:text-white">Recent Activity</h3>
        </div>
        <div className="space-y-4">
          {data.recentActivity.map((log, i) => (
            <div key={log.id} className="flex gap-4">
              <div className="relative flex flex-col items-center">
                <div className="h-2.5 w-2.5 rounded-full bg-maven-500" />
                {i < data.recentActivity.length - 1 && (
                  <div className="w-px flex-1 bg-gray-200 dark:bg-gray-700" />
                )}
              </div>
              <div className="flex-1 pb-4">
                <p className="text-sm text-gray-900 dark:text-white">
                  <span className="font-medium">
                    {log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System'}
                  </span>{' '}
                  <span className="text-maven-600 dark:text-maven-400">{log.action.toLowerCase()}</span>{' '}
                  {log.entityType.toLowerCase()}
                  {log.asset && (
                    <span className="text-gray-500"> — {log.asset.name} ({log.asset.assetTag})</span>
                  )}
                </p>
                {log.details && <p className="mt-0.5 text-xs text-gray-500">{log.details}</p>}
                <p className="mt-1 text-xs text-gray-400">
                  {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
