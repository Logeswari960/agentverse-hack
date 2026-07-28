import { useStore } from '../../store';
import { TriageBadge, EmptyState, Spinner } from '../layout/UI';

export default function TriageQueue() {
  const { triageQueue, triageLoading, confirmTriage } = useStore();

  if (triageLoading) return <div className="flex justify-center py-8"><Spinner /></div>;
  if (!triageQueue.length) return <EmptyState message="No active triage assessments" />;

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-700">
      <table className="min-w-full divide-y divide-gray-700 text-sm">
        <thead className="bg-gray-800">
          <tr>
            {['Patient','Category','Level','Risk','Wait','Department','Status',''].map(h => (
              <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wide">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800 bg-gray-900">
          {triageQueue.map(t => (
            <tr key={t.assessmentId} className="hover:bg-gray-800 transition-colors">
              <td className="px-4 py-3 font-mono text-xs text-gray-300">{t.patientId}</td>
              <td className="px-4 py-3"><TriageBadge category={t.triageCategory} /></td>
              <td className="px-4 py-3 text-xs text-gray-300">{t.emergencyLevel}</td>
              <td className="px-4 py-3 text-white font-semibold">{t.riskScore}</td>
              <td className="px-4 py-3 text-gray-300">{t.waitingTime}m</td>
              <td className="px-4 py-3 text-xs text-gray-400 max-w-[160px] truncate">{t.recommendedDepartment}</td>
              <td className="px-4 py-3">
                <span className={`text-xs px-2 py-0.5 rounded ${t.status === 'CONFIRMED' ? 'bg-green-900 text-green-300' : 'bg-gray-700 text-gray-300'}`}>
                  {t.status}
                </span>
              </td>
              <td className="px-4 py-3">
                {t.status === 'PENDING' && (
                  <button
                    onClick={() => confirmTriage(t.assessmentId, 'nurse-on-duty')}
                    className="text-xs text-brand-400 hover:text-brand-300 hover:underline"
                  >
                    Confirm
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
