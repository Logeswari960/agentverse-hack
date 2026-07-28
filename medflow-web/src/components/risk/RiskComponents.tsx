import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { useStore } from '../../store';
import { Spinner, ConfidenceBar, Card } from '../layout/UI';
import type { PatientRiskResult } from '../../types';

const inp = 'w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-brand-500';
const lbl = 'block text-xs text-gray-400 mb-1';

export function RiskForm({ onResult }: { onResult: (r: PatientRiskResult) => void }) {
  const { runRisk, riskLoading } = useStore();
  const { register, handleSubmit } = useForm({
    defaultValues: { patientId: '', heartRate: '', systolicBP: '', diastolicBP: '', temperature: '', oxygenSaturation: '', respiratoryRate: '', priorConditions: '', medications: '', allergies: '' },
  });

  const onSubmit = async (data: any) => {
    const result = await runRisk({
      patientId: data.patientId,
      vitals: {
        heartRate:        data.heartRate        ? Number(data.heartRate)        : undefined,
        systolicBP:       data.systolicBP       ? Number(data.systolicBP)       : undefined,
        diastolicBP:      data.diastolicBP      ? Number(data.diastolicBP)      : undefined,
        temperature:      data.temperature      ? Number(data.temperature)      : undefined,
        oxygenSaturation: data.oxygenSaturation ? Number(data.oxygenSaturation) : undefined,
        respiratoryRate:  data.respiratoryRate  ? Number(data.respiratoryRate)  : undefined,
      },
      history: {
        priorConditions: data.priorConditions.split(',').map((s: string) => s.trim()).filter(Boolean),
        medications:     data.medications.split(',').map((s: string) => s.trim()).filter(Boolean),
        allergies:       data.allergies.split(',').map((s: string) => s.trim()).filter(Boolean),
      },
    });
    onResult(result);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className={lbl}>Patient ID *</label>
        <input {...register('patientId')} className={inp} placeholder="pat-xxx" required />
      </div>
      <div>
        <p className="text-xs text-gray-400 mb-2 uppercase tracking-wide">Vital Signs</p>
        <div className="grid grid-cols-3 gap-3">
          {[
            { name: 'heartRate',        label: 'Heart Rate (bpm)' },
            { name: 'systolicBP',       label: 'Systolic BP' },
            { name: 'diastolicBP',      label: 'Diastolic BP' },
            { name: 'temperature',      label: 'Temperature (°C)' },
            { name: 'oxygenSaturation', label: 'SpO₂ (%)' },
            { name: 'respiratoryRate',  label: 'Resp. Rate (/min)' },
          ].map(f => (
            <div key={f.name}>
              <label className={lbl}>{f.label}</label>
              <input type="number" {...register(f.name as any)} className={inp} />
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div><label className={lbl}>Prior Conditions</label><input {...register('priorConditions')} className={inp} placeholder="diabetes, hypertension" /></div>
        <div><label className={lbl}>Medications</label><input {...register('medications')} className={inp} /></div>
        <div><label className={lbl}>Allergies</label><input {...register('allergies')} className={inp} /></div>
      </div>
      <button type="submit" disabled={riskLoading}
        className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2">
        {riskLoading ? <><Spinner size="sm" /> Predicting…</> : '📊 Run Risk Prediction'}
      </button>
    </form>
  );
}

const RISK_COLOR = (pct: number) => pct >= 50 ? 'text-red-400' : pct >= 25 ? 'text-yellow-400' : 'text-green-400';

export function RiskResultCard({ result }: { result: PatientRiskResult }) {
  const predictions = Object.entries(result.predictions) as [string, { riskPercent: number; confidence: number }][];
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <Card>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">Risk Predictions</p>
        <div className="space-y-3">
          {predictions.map(([key, pred]) => (
            <div key={key} className="flex items-center justify-between">
              <span className="text-sm text-gray-300 capitalize w-40">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
              <div className="flex-1 mx-4">
                <div className="bg-gray-700 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pred.riskPercent}%` }}
                    transition={{ duration: 0.6 }}
                    className={`h-2 rounded-full ${pred.riskPercent >= 50 ? 'bg-red-500' : pred.riskPercent >= 25 ? 'bg-yellow-400' : 'bg-green-500'}`}
                  />
                </div>
              </div>
              <span className={`text-sm font-bold w-14 text-right ${RISK_COLOR(pred.riskPercent)}`}>{pred.riskPercent}%</span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Recommended Action</p>
        <p className="text-sm text-white font-medium">{result.recommendedAction}</p>
        <div className="mt-3">
          <p className="text-xs text-gray-400 mb-1">Model Confidence</p>
          <ConfidenceBar score={result.confidenceScore} />
        </div>
      </Card>
      <Card>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Reasoning</p>
        <p className="text-sm text-gray-300 leading-relaxed">{result.reasoning}</p>
      </Card>
    </motion.div>
  );
}
