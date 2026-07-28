import { useState } from 'react';
import { SectionHeader, Card } from '../components/layout/UI';
import { RiskForm, RiskResultCard } from '../components/risk/RiskComponents';
import type { PatientRiskResult } from '../types';

export default function RiskPage() {
  const [result, setResult] = useState<PatientRiskResult | null>(null);
  return (
    <div className="space-y-6">
      <SectionHeader title="📊 Patient Risk Prediction" sub="Predict ICU admission, cardiac arrest, sepsis, respiratory failure and mortality risk" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card><RiskForm onResult={setResult} /></Card>
        {result && <RiskResultCard result={result} />}
      </div>
    </div>
  );
}
