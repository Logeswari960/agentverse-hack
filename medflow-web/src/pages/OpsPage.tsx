import { useState } from 'react';
import { SectionHeader, Card } from '../components/layout/UI';
import { OpsForm, OpsInsightCard } from '../components/ops/OpsComponents';
import type { OpsInsightResult } from '../types';

export default function OpsPage() {
  const [result, setResult] = useState<OpsInsightResult | null>(null);
  return (
    <div className="space-y-6">
      <SectionHeader title="⚙️ Hospital Operations Intelligence" sub="Monitor KPIs, predict bottlenecks and get actionable suggestions" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card><OpsForm onResult={setResult} /></Card>
        {result && <OpsInsightCard result={result} />}
      </div>
    </div>
  );
}
