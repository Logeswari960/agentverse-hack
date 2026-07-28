import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useStore } from '../../store';
import { Spinner } from '../layout/UI';
import type { TeamResult } from '../../types';

const EMERGENCY_TYPES = ['HEART_ATTACK','STROKE','TRAUMA','ACCIDENT','BURN','RESPIRATORY_FAILURE','SEPSIS','POISONING','PEDIATRIC_EMERGENCY','OBSTETRIC_EMERGENCY','CRITICAL_EMERGENCY','CARDIAC_ARREST','ANAPHYLAXIS','DIABETIC_EMERGENCY','NEUROLOGICAL'];

const schema = z.object({
  patientId:     z.string().min(1),
  emergencyType: z.string().min(1),
  severity:      z.enum(['CRITICAL','HIGH','MEDIUM','LOW']),
  age:           z.coerce.number().int().min(0).max(150),
  symptoms:      z.string().min(1),
  medicalHistory: z.string(),
  allergies:     z.string(),
  heartRate:     z.coerce.number().optional(),
  oxygenSat:     z.coerce.number().optional(),
  bloodPressure: z.string().optional(),
  gcsScore:      z.coerce.number().optional(),
});
type F = z.infer<typeof schema>;

const inp = 'w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-brand-500';
const lbl = 'block text-xs text-gray-400 mb-1';

export default function TeamForm({ onResult }: { onResult: (r: TeamResult) => void }) {
  const { runTeam, teamLoading } = useStore();
  const { register, handleSubmit } = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: { emergencyType: 'HEART_ATTACK', severity: 'HIGH' },
  });

  const onSubmit = async (data: F) => {
    const result = await runTeam({
      patientId:      data.patientId,
      emergencyType:  data.emergencyType as any,
      severity:       data.severity,
      age:            data.age,
      symptoms:       data.symptoms.split(',').map(s => s.trim()).filter(Boolean),
      medicalHistory: data.medicalHistory.split(',').map(s => s.trim()).filter(Boolean),
      allergies:      data.allergies.split(',').map(s => s.trim()).filter(Boolean),
      vitalSigns: {
        heartRate:     data.heartRate || undefined,
        oxygenSaturation: data.oxygenSat || undefined,
        bloodPressure: data.bloodPressure || undefined,
        gcsScore:      data.gcsScore || undefined,
      },
    });
    onResult(result);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div><label className={lbl}>Patient ID *</label><input {...register('patientId')} className={inp} /></div>
        <div><label className={lbl}>Age *</label><input type="number" {...register('age')} className={inp} /></div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={lbl}>Emergency Type *</label>
          <select {...register('emergencyType')} className={inp}>
            {EMERGENCY_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
          </select>
        </div>
        <div>
          <label className={lbl}>Severity *</label>
          <select {...register('severity')} className={inp}>
            {['CRITICAL','HIGH','MEDIUM','LOW'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div><label className={lbl}>Symptoms (comma-sep) *</label><input {...register('symptoms')} className={inp} placeholder="chest pain, shortness of breath" /></div>
      <div className="grid grid-cols-2 gap-4">
        <div><label className={lbl}>Medical History</label><input {...register('medicalHistory')} className={inp} /></div>
        <div><label className={lbl}>Allergies</label><input {...register('allergies')} className={inp} /></div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <div><label className={lbl}>HR (bpm)</label><input type="number" {...register('heartRate')} className={inp} /></div>
        <div><label className={lbl}>SpO₂ (%)</label><input type="number" {...register('oxygenSat')} className={inp} /></div>
        <div><label className={lbl}>BP</label><input {...register('bloodPressure')} className={inp} placeholder="120/80" /></div>
        <div><label className={lbl}>GCS</label><input type="number" {...register('gcsScore')} className={inp} /></div>
      </div>
      <button type="submit" disabled={teamLoading}
        className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2">
        {teamLoading ? <><Spinner size="sm" /> Matching…</> : '👨‍⚕️ Find Best Team'}
      </button>
    </form>
  );
}
