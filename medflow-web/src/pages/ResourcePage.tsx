import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { SectionHeader, Card, Spinner } from '../components/layout/UI';
import { ResourceSummaryGrid, ResourceTable } from '../components/resource/ResourceGrid';

const RESOURCE_TYPES = ['ICU_BED','EMERGENCY_BED','GENERAL_BED','ISOLATION_BED','VENTILATOR','OXYGEN_UNIT','ECG_MONITOR','DEFIBRILLATOR','WHEELCHAIR','MEDICAL_EQUIPMENT'];

const inp = 'w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-brand-500';
const lbl = 'block text-xs text-gray-400 mb-1';

export default function ResourcePage() {
  const { fetchResources, fetchResourceSummary, createResource, resourceLoading } = useStore();
  const [form, setForm] = useState({ name: '', type: 'ICU_BED', location: '' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { fetchResources(); fetchResourceSummary(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createResource({ name: form.name, type: form.type as any, location: form.location || undefined });
    setForm({ name: '', type: 'ICU_BED', location: '' });
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <SectionHeader title="🛏️ Hospital Resources" sub="Monitor and manage all hospital resources in real time" />
        <button onClick={() => setShowForm(s => !s)}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg">
          {showForm ? 'Cancel' : '+ Add Resource'}
        </button>
      </div>

      {showForm && (
        <Card>
          <form onSubmit={handleCreate} className="grid grid-cols-3 gap-4 items-end">
            <div><label className={lbl}>Name *</label><input value={form.name} onChange={e => setForm(s => ({ ...s, name: e.target.value }))} className={inp} required /></div>
            <div>
              <label className={lbl}>Type *</label>
              <select value={form.type} onChange={e => setForm(s => ({ ...s, type: e.target.value }))} className={inp}>
                {RESOURCE_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
              </select>
            </div>
            <div><label className={lbl}>Location</label><input value={form.location} onChange={e => setForm(s => ({ ...s, location: e.target.value }))} className={inp} /></div>
            <div className="col-span-3">
              <button type="submit" disabled={resourceLoading}
                className="px-6 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm rounded-lg flex items-center gap-2">
                {resourceLoading ? <Spinner size="sm" /> : null} Create Resource
              </button>
            </div>
          </form>
        </Card>
      )}

      <ResourceSummaryGrid />
      <ResourceTable />
    </div>
  );
}
