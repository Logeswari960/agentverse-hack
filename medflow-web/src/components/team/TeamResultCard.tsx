import { motion } from 'framer-motion';
import { ConfidenceBar, Card } from '../layout/UI';
import type { TeamResult, StaffSummary } from '../../types';

function StaffCard({ staff, role }: { staff: StaffSummary; role: string }) {
  const avail = staff.availability === 'AVAILABLE' ? 'text-green-400' : 'text-yellow-400';
  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-gray-400 uppercase">{role}</span>
        <span className={`text-xs font-medium ${avail}`}>{staff.availability}</span>
      </div>
      <p className="text-white font-semibold">{staff.name}</p>
      {staff.specialization && <p className="text-xs text-brand-400 mt-0.5">{staff.specialization}</p>}
      <p className="text-xs text-gray-400">{staff.department}</p>
      <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
        <span>Patients: {staff.currentPatients}</span>
        <span>Score: {staff.score.toFixed(1)}</span>
      </div>
      {staff.reasons.length > 0 && (
        <ul className="mt-2 space-y-0.5">
          {staff.reasons.slice(0, 3).map((r, i) => (
            <li key={i} className="text-xs text-gray-400 flex gap-1">
              <span className="text-brand-500">›</span>{r}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function TeamResultCard({ result }: { result: TeamResult }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs text-gray-400">Emergency</p>
            <p className="text-sm font-semibold text-white">{result.emergencyType.replace(/_/g, ' ')}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">Est. Response Time</p>
            <p className="text-lg font-bold text-brand-400">{result.estimatedResponseTime} min</p>
          </div>
        </div>
        <div className="mb-4">
          <p className="text-xs text-gray-400 mb-1">Confidence</p>
          <ConfidenceBar score={result.confidenceScore} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {result.recommendedDoctor
            ? <StaffCard staff={result.recommendedDoctor} role="Doctor" />
            : <div className="bg-gray-900 rounded-lg p-4 text-center text-gray-500 text-sm">No doctor available</div>}
          {result.recommendedNurse
            ? <StaffCard staff={result.recommendedNurse} role="Nurse" />
            : <div className="bg-gray-900 rounded-lg p-4 text-center text-gray-500 text-sm">No nurse available</div>}
        </div>
      </Card>
      <Card>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Agent Reasoning</p>
        <p className="text-sm text-gray-300 leading-relaxed">{result.reasoning}</p>
      </Card>
    </motion.div>
  );
}
