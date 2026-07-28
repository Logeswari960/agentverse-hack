import { useState } from 'react';
import { SectionHeader, Card } from '../components/layout/UI';
import { AlertForm, AlertLog } from '../components/comm/CommComponents';
import type { AlertResult } from '../types';

export default function CommPage() {
  const [results, setResults] = useState<AlertResult[]>([]);
  return (
    <div className="space-y-6">
      <SectionHeader title="📡 Emergency Communication" sub="Send multi-channel alerts to doctors, nurses and medical teams" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card><AlertForm onResult={r => setResults(s => [r, ...s])} /></Card>
        <div><AlertLog results={results} /></div>
      </div>
    </div>
  );
}
