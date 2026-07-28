import { useState } from 'react';
import { SectionHeader, Card } from '../components/layout/UI';
import TeamForm from '../components/team/TeamForm';
import TeamResultCard from '../components/team/TeamResultCard';
import type { TeamResult } from '../types';

export default function TeamPage() {
  const [result, setResult] = useState<TeamResult | null>(null);
  return (
    <div className="space-y-6">
      <SectionHeader title="👨⚕️ Medical Team Coordination" sub="Automatically match the best doctor and nurse to every emergency" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card><TeamForm onResult={setResult} /></Card>
        {result && <TeamResultCard result={result} />}
      </div>
    </div>
  );
}
