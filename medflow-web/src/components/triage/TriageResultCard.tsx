import { motion } from 'framer-motion';
import { TriageBadge, ConfidenceBar, Card } from '../layout/UI';
import type { TriageResult } from '../../types';

const LEVEL_COLOR: Record<string, string> = {
  RESUSCITATION: 'text-red-400',
  EMERGENT:      'text-orange-400',
  URGENT:        'text-yellow-400',
  SEMI_URGENT:   'text-green-400',
  NON_URGENT:    'text-blue-400',
};

export default function TriageResultCard({ result }: { result: TriageResult }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Primary output */}
      <Card>
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-xs text-gray-400 mb-1">Triage Decision</p>
            <TriageBadge category={result.triageCategory} />
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400 mb-1">Emergency Level</p>
            <span className={`text-sm font-semibold ${LEVEL_COLOR[result.emergencyLevel] ?? 'text-white'}`}>
              {result.emergencyLevel}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="bg-gray-900 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-400">Risk Score</p>
            <p className="text-xl font-bold text-white">{result.riskScore}</p>
          </div>
          <div className="bg-gray-900 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-400">Priority</p>
            <p className="text-xl font-bold text-white">{result.priorityScore ?? result.riskScore}</p>
            <p className="text-xs text-gray-400 mt-1">{result.riskLevel ?? '—'}</p>
          </div>
          <div className="bg-gray-900 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-400">Wait Time</p>
            <p className="text-xl font-bold text-white">{result.waitingTime} min</p>
          </div>
          <div className="bg-gray-900 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-400">Department</p>
            <p className="text-xs font-semibold text-white mt-1">{result.recommendedDepartment}</p>
          </div>
        </div>

        <div className="mb-3">
          <p className="text-xs text-gray-400 mb-1">Confidence</p>
          <ConfidenceBar score={result.confidenceScore} />
        </div>
        {result.recommendedAction && (
          <div className="mt-3 text-sm text-gray-300">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Recommended Action</p>
            <p>{result.recommendedAction}</p>
          </div>
        )}
      </Card>

      {/* Reasoning */}
      <Card>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Agent Reasoning</p>
        <p className="text-sm text-gray-300 leading-relaxed">{result.reasoning}</p>
      </Card>

      {/* Alternatives */}
      {result.alternativeAssessment.length > 0 && (
        <Card>
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">Alternative Assessments</p>
          <div className="space-y-3">
            {result.alternativeAssessment.map(alt => (
              <div key={alt.rank} className="flex items-center justify-between bg-gray-900 rounded-lg px-3 py-2">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-500">#{alt.rank}</span>
                  <TriageBadge category={alt.triageCategory} />
                </div>
                <div className="flex items-center gap-4 text-xs text-gray-400">
                  <span>Risk: {alt.riskScore}</span>
                  <span>Wait: {alt.waitingTime}m</span>
                  <span className="text-gray-500 max-w-xs truncate">{alt.recommendedDepartment}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </motion.div>
  );
}
