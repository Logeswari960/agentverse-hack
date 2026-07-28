import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { SectionHeader, Card } from '../components/layout/UI';
import TriageForm from '../components/triage/TriageForm';
import TriageResultCard from '../components/triage/TriageResultCard';
import TriageQueue from '../components/triage/TriageQueue';
import type { TriageResult } from '../types';

export default function TriagePage() {
  const { fetchTriageQueue } = useStore();
  const [result, setResult] = useState<TriageResult | null>(null);
  const [tab, setTab] = useState<'assess' | 'queue'>('assess');

  useEffect(() => { fetchTriageQueue(); }, []);

  return (
    <div className="space-y-6">
      <SectionHeader title="🚨 Emergency Triage Intelligence" sub="Analyse incoming patients and assign the correct triage priority" />

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-800 rounded-lg p-1 w-fit">
        {(['assess', 'queue'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === t ? 'bg-brand-600 text-white' : 'text-gray-400 hover:text-white'}`}>
            {t === 'assess' ? 'New Assessment' : 'Live Queue'}
          </button>
        ))}
      </div>

      {tab === 'assess' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card><TriageForm onResult={r => { setResult(r); }} /></Card>
          {result && <TriageResultCard result={result} />}
        </div>
      ) : (
        <TriageQueue />
      )}
    </div>
  );
}
