import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import clsx from 'clsx';

interface KPICardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  trend?: string;
  color: 'blue' | 'green' | 'purple' | 'amber' | 'slate';
  delay?: number;
}

const colorMap = {
  blue: 'from-maven-600 to-maven-500',
  green: 'from-emerald-600 to-emerald-500',
  purple: 'from-indigo-600 to-indigo-500',
  amber: 'from-amber-500 to-amber-400',
  slate: 'from-slate-600 to-slate-500',
};

const iconBgMap = {
  blue: 'bg-maven-100 text-maven-700 dark:bg-maven-900/50 dark:text-maven-300',
  green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
  purple: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
  slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export function KPICard({ title, value, icon: Icon, trend, color, delay = 0 }: KPICardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="glass-card group relative overflow-hidden p-6 transition-shadow hover:shadow-card-hover"
    >
      <div className={clsx('absolute inset-x-0 top-0 h-1 bg-gradient-to-r', colorMap[color])} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            {value.toLocaleString()}
          </p>
          {trend && (
            <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{trend}</p>
          )}
        </div>
        <div className={clsx('rounded-xl p-3', iconBgMap[color])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </motion.div>
  );
}
