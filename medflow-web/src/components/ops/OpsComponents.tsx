import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { useStore } from '../../store';
import { Spinner, ConfidenceBar, Card, StatCard } from '../layout/UI';
import type { OpsInsightResult } from '../../types';

const inp = 'w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-brand-500';
const lbl = 'block text-xs text-gray-400 mb-1';

export function OpsForm({ onResult }: { onResult: (r: OpsInsightResult) => void }) {
  const { runOps, opsLoading } = useStore();
  const { register, handleSubmit } = useForm({
    defaultValues: {
      emergencyQueue: 12,
      bedOccupancy: 78,
      waitingTimeAvg: 35,
      doctorWorkload: '{"dr-1":4,"dr-2":3,"dr-3":5}',
      nurseWorkload:  '{"nu-1":6,"nu-2":5,"nu-3":7}',
      equipmentUsage: '{"ventilator":80,"ecg":60}',
      resourceUtil:   '{"icu":85,"emergency":70}',
      departmentPerf: '{"EMERGENCY":{"throughput":20,"avgWait":30},"ICU":{"throughput":5,"avgWait":120}}',
    },
  });

  const onSubmit = async (data: any) => {
    const parse = (s: string) => { try { return JSON.parse(s); } catch { return {}; } };
    const result = await runOps({
      emergencyQueue: Number(data.emergencyQueue),
      bedOccupancy:   Number(data.bedOccupancy),
      waitingTimeAvg: Number(data.waitingTimeAvg),
      doctorWorkload: parse(data.doctorWorkload),
      nurseWorkload:  parse(data.nurseWorkload),
      equipmentUsage: parse(data.equipmentUsage),
      resourceUtil:   parse(data.resourceUtil),
      departmentPerf: parse(data.departmentPerf),
    });
    onResult(result);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div><label className={lbl}>Emergency Queue</label><input type="number" {...register('emergencyQueue')} className={inp} /></div>
        <div><label className={lbl}>Bed Occupancy (%)</label><input type="number" {...register('bedOccupancy')} className={inp} /></div>
        <div><label className={lbl}>Avg Waiting Time (min)</label><input type="number" {...register('waitingTimeAvg')} className={inp} /></div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div><label className={lbl}>Doctor Workload (JSON)</label><input {...register('doctorWorkload')} className={inp} /></div>
        <div><label className={lbl}>Nurse Workload (JSON)</label><input {...register('nurseWorkload')} className={inp} /></div>
        <div><label className={lbl}>Equipment Usage (JSON)</label><input {...register('equipmentUsage')} className={inp} /></div>
        <div><label className={lbl}>Resource Utilisation (JSON)</label><input {...register('resourceUtil')} className={inp} /></div>
      </div>
      <div><label className={lbl}>Department Performance (JSON)</label><input {...register('departmentPerf')} className={inp} /></div>
      <button type="submit" disabled={opsLoading}
        className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2">
        {opsLoading ? <><Spinner size="sm" /> Analysing…</> : '⚙️ Run Ops Intelligence'}
      </button>
    </form>
  );
}

export function OpsInsightCard({ result }: { result: OpsInsightResult }) {
  const { kpis, predictions, suggestions, confidenceScore, reasoning } = result;
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Emergency Queue" value={kpis.emergencyQueue} icon="🚨" color={kpis.emergencyQueue > 25 ? 'text-red-400' : 'text-green-400'} />
        <StatCard label="Bed Occupancy" value={`${kpis.bedOccupancy}%`} icon="🛏️" color={kpis.bedOccupancy >= 90 ? 'text-red-400' : 'text-yellow-400'} />
        <StatCard label="Avg Wait" value={`${kpis.avgWaitingTime}m`} icon="⏱️" color={kpis.avgWaitingTime > 60 ? 'text-red-400' : 'text-green-400'} />
        <StatCard label="Avg Doctor Load" value={kpis.avgDoctorLoad} icon="👨‍⚕️" />
        <StatCard label="Avg Nurse Load" value={kpis.avgNurseLoad} icon="👩‍⚕️" />
        <StatCard label="Equipment Util" value={`${kpis.equipmentUtilPercent}%`} icon="🔧" />
      </div>
      <Card>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">Predictions</p>
        <div className="space-y-2">
          {predictions.map((p, i) => (
            <div key={i} className="flex items-center justify-between text-sm">
              <span className="text-gray-300 capitalize">{p.metric.replace(/([A-Z])/g, ' $1').trim()}</span>
              <span className="text-gray-400 text-xs">{p.horizonMinutes}m horizon</span>
              <span className="text-white font-semibold">{p.prediction}</span>
              <span className="text-xs text-gray-500">conf {Math.round(p.confidence * 100)}%</span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">Suggestions</p>
        <ul className="space-y-2">
          {suggestions.map((s, i) => (
            <li key={i} className="flex gap-2 text-sm text-gray-300">
              <span className="text-brand-500 mt-0.5">›</span>{s}
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <p className="text-xs text-gray-400 mb-1">Confidence</p>
        <ConfidenceBar score={confidenceScore} />
        <p className="text-xs text-gray-400 uppercase tracking-wide mt-3 mb-2">Reasoning</p>
        <p className="text-sm text-gray-300 leading-relaxed">{reasoning}</p>
      </Card>
    </motion.div>
  );
}
