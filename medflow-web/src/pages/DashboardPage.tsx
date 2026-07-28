import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import { StatCard, TriageBadge, Spinner } from '../components/layout/UI';

const AGENTS = [
  { to: '/triage',    icon: '🚨', title: 'Emergency Triage',        desc: 'Assign triage priority to incoming patients' },
  { to: '/team',      icon: '👨⚕️', title: 'Medical Team',            desc: 'Match best doctor & nurse to each emergency' },
  { to: '/resources', icon: '🛏️', title: 'Resource Optimization',   desc: 'Allocate ICU beds, ventilators & equipment' },
  { to: '/risk',      icon: '📊', title: 'Patient Risk Prediction',  desc: 'Predict ICU admission, sepsis & mortality risk' },
  { to: '/comm',      icon: '📡', title: 'Emergency Communication',  desc: 'Send multi-channel alerts to medical staff' },
  { to: '/ops',       icon: '⚙️', title: 'Ops Intelligence',         desc: 'Monitor KPIs and predict operational bottlenecks' },
];

export default function DashboardPage() {
  const { triageQueue, fetchTriageQueue, fetchTriageStats, triageLoading } = useStore();

  useEffect(() => {
    fetchTriageQueue();
    fetchTriageStats();
  }, []);

  const immediate = triageQueue.filter(t => t.triageCategory === 'IMMEDIATE').length;
  const emergent  = triageQueue.filter(t => t.triageCategory === 'EMERGENT').length;
  const pending   = triageQueue.filter(t => t.status === 'PENDING').length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">MedFlow Agent Dashboard</h1>
        <p className="text-sm text-gray-400 mt-1">Intelligent Hospital Emergency Coordination Platform</p>
      </div>

      {/* Live triage stats */}
      <div>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">Live Triage Status</p>
        {triageLoading ? (
          <div className="flex justify-center py-6"><Spinner /></div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="Active Queue"    value={triageQueue.length} icon="📋" color="text-white" />
            <StatCard label="IMMEDIATE"       value={immediate}          icon="🔴" color="text-red-400" />
            <StatCard label="EMERGENT"        value={emergent}           icon="🟠" color="text-orange-400" />
            <StatCard label="Pending Confirm" value={pending}            icon="⏳" color="text-yellow-400" />
          </div>
        )}
      </div>

      {/* Recent triage queue */}
      {triageQueue.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-gray-400 uppercase tracking-wide">Recent Assessments</p>
            <Link to="/triage" className="text-xs text-brand-400 hover:text-brand-300">View all →</Link>
          </div>
          <div className="space-y-2">
            {triageQueue.slice(0, 5).map(t => (
              <div key={t.assessmentId} className="flex items-center justify-between bg-gray-800 border border-gray-700 rounded-lg px-4 py-3">
                <div className="flex items-center gap-3">
                  <TriageBadge category={t.triageCategory} />
                  <span className="text-sm text-gray-300 font-mono">{t.patientId}</span>
                </div>
                <div className="flex items-center gap-4 text-xs text-gray-400">
                  <span>Risk: <span className="text-white font-semibold">{t.riskScore}</span></span>
                  <span>Wait: <span className="text-white">{t.waitingTime}m</span></span>
                  <span className="text-gray-500 max-w-[140px] truncate">{t.recommendedDepartment}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Agent cards */}
      <div>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">AI Agents</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {AGENTS.map((a, i) => (
            <motion.div
              key={a.to}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link to={a.to} className="block bg-gray-800 border border-gray-700 hover:border-brand-600 rounded-xl p-5 transition-colors group">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{a.icon}</span>
                  <div>
                    <p className="text-sm font-semibold text-white group-hover:text-brand-400 transition-colors">{a.title}</p>
                    <p className="text-xs text-gray-400 mt-1">{a.desc}</p>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
