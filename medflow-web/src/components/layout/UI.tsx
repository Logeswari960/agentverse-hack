import { motion } from 'framer-motion';
import type { TriageCategory } from '../../types';

// ─── Badge ────────────────────────────────────────────────────────────────────

const TRIAGE_COLORS: Record<TriageCategory, string> = {
  IMMEDIATE:   'bg-red-600 text-white',
  EMERGENT:    'bg-orange-500 text-white',
  URGENT:      'bg-yellow-400 text-gray-900',
  LESS_URGENT: 'bg-green-500 text-white',
  NON_URGENT:  'bg-blue-500 text-white',
};

export function TriageBadge({ category }: { category: TriageCategory }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${TRIAGE_COLORS[category]}`}>
      {category.replace('_', ' ')}
    </span>
  );
}

export function StatusBadge({ status, color }: { status: string; color?: string }) {
  const base = color ?? 'bg-gray-700 text-gray-200';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${base}`}>
      {status}
    </span>
  );
}

// ─── StatCard ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
  icon?: string;
}

export function StatCard({ label, value, sub, color = 'text-brand-400', icon }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800 rounded-xl p-4 flex flex-col gap-1 border border-gray-700"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400 uppercase tracking-wide">{label}</span>
        {icon && <span className="text-lg">{icon}</span>}
      </div>
      <span className={`text-2xl font-bold ${color}`}>{value}</span>
      {sub && <span className="text-xs text-gray-500">{sub}</span>}
    </motion.div>
  );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sz = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-10 w-10' : 'h-6 w-6';
  return (
    <div className={`${sz} animate-spin rounded-full border-2 border-gray-600 border-t-brand-500`} />
  );
}

// ─── ConfidenceBar ────────────────────────────────────────────────────────────

export function ConfidenceBar({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const color = pct >= 80 ? 'bg-green-500' : pct >= 50 ? 'bg-yellow-400' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-700 rounded-full h-2">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6 }}
          className={`h-2 rounded-full ${color}`}
        />
      </div>
      <span className="text-xs text-gray-300 w-10 text-right">{pct}%</span>
    </div>
  );
}

// ─── SectionHeader ────────────────────────────────────────────────────────────

export function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-xl font-bold text-white">{title}</h1>
      {sub && <p className="text-sm text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-gray-800 border border-gray-700 rounded-xl p-5 ${className}`}>
      {children}
    </div>
  );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-gray-500">
      <span className="text-4xl mb-3">🏥</span>
      <p className="text-sm">{message}</p>
    </div>
  );
}

// ─── ErrorBanner ─────────────────────────────────────────────────────────────

export function ErrorBanner({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-red-900/60 border border-red-700 text-red-200 text-sm px-4 py-3 rounded-lg flex items-center justify-between mb-4"
    >
      <span>{message}</span>
      <button onClick={onClose} className="ml-4 text-red-300 hover:text-white">✕</button>
    </motion.div>
  );
}
