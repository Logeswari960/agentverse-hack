import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../../store';
import { Spinner, EmptyState } from '../layout/UI';
import type { ResourceStatus } from '../../types';

const STATUS_COLOR: Record<ResourceStatus, string> = {
  AVAILABLE:   'bg-green-500/20 text-green-400 border-green-700',
  RESERVED:    'bg-yellow-500/20 text-yellow-400 border-yellow-700',
  ALLOCATED:   'bg-red-500/20 text-red-400 border-red-700',
  MAINTENANCE: 'bg-gray-500/20 text-gray-400 border-gray-600',
  OFFLINE:     'bg-gray-700/20 text-gray-500 border-gray-700',
};

export function ResourceSummaryGrid() {
  const { resourceSummary, fetchResourceSummary } = useStore();
  useEffect(() => { fetchResourceSummary(); }, []);

  const entries = Object.entries(resourceSummary);
  if (!entries.length) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
      {entries.map(([type, counts]) => {
        const pct = counts.total > 0 ? Math.round((counts.available / counts.total) * 100) : 0;
        const color = pct >= 60 ? 'text-green-400' : pct >= 30 ? 'text-yellow-400' : 'text-red-400';
        return (
          <motion.div
            key={type}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gray-800 border border-gray-700 rounded-xl p-3"
          >
            <p className="text-xs text-gray-400 truncate mb-1">{type.replace(/_/g, ' ')}</p>
            <p className={`text-xl font-bold ${color}`}>{counts.available}<span className="text-sm text-gray-500">/{counts.total}</span></p>
            <div className="mt-1.5 bg-gray-700 rounded-full h-1.5">
              <div className={`h-1.5 rounded-full ${pct >= 60 ? 'bg-green-500' : pct >= 30 ? 'bg-yellow-400' : 'bg-red-500'}`} style={{ width: `${pct}%` }} />
            </div>
            <p className="text-xs text-gray-500 mt-1">{pct}% free</p>
          </motion.div>
        );
      })}
    </div>
  );
}

export function ResourceTable() {
  const { resources, resourceLoading, updateResource, deleteResource } = useStore();

  if (resourceLoading) return <div className="flex justify-center py-8"><Spinner /></div>;
  if (!resources.length) return <EmptyState message="No resources found" />;

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-700">
      <table className="min-w-full divide-y divide-gray-700 text-sm">
        <thead className="bg-gray-800">
          <tr>
            {['Name', 'Type', 'Status', 'Location', ''].map(h => (
              <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800 bg-gray-900">
          {resources.map(r => (
            <tr key={r.id} className="hover:bg-gray-800 transition-colors">
              <td className="px-4 py-3 font-medium text-white">{r.name}</td>
              <td className="px-4 py-3 text-xs text-gray-400">{r.type.replace(/_/g, ' ')}</td>
              <td className="px-4 py-3">
                <span className={`text-xs px-2 py-0.5 rounded border ${STATUS_COLOR[r.status]}`}>{r.status}</span>
              </td>
              <td className="px-4 py-3 text-xs text-gray-400">{r.location ?? '—'}</td>
              <td className="px-4 py-3 flex gap-3">
                <select
                  value={r.status}
                  onChange={e => updateResource(r.id, { status: e.target.value as ResourceStatus })}
                  className="text-xs bg-gray-800 border border-gray-700 rounded px-2 py-1 text-gray-300"
                >
                  {['AVAILABLE','RESERVED','ALLOCATED','MAINTENANCE','OFFLINE'].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button onClick={() => deleteResource(r.id)} className="text-xs text-red-400 hover:text-red-300">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
