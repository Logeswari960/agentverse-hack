import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useStore } from '../../store';
import { Spinner } from '../layout/UI';
import type { TriageResult } from '../../types';

const schema = z.object({
  patientId:    z.string().min(1, 'Required'),
  age:          z.coerce.number().int().min(0).max(150),
  painLevel:    z.coerce.number().int().min(0).max(10),
  arrivalMode:  z.enum(['AMBULANCE','WALK_IN','HELICOPTER','POLICE','TRANSFER']),
  symptoms:     z.array(z.object({ value: z.string().min(1) })).min(1),
  existingDiseases: z.string(),
  medicalHistory:   z.string(),
  allergies:        z.string(),
  heartRate:        z.coerce.number().optional(),
  bloodPressure:    z.string().optional(),
  oxygenSaturation: z.coerce.number().optional(),
  temperature:      z.coerce.number().optional(),
  respiratoryRate:  z.coerce.number().optional(),
  gcsScore:         z.coerce.number().optional(),
});

type FormValues = z.infer<typeof schema>;

const input = 'w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-brand-500';
const label = 'block text-xs text-gray-400 mb-1';

export default function TriageForm({ onResult }: { onResult: (r: TriageResult) => void }) {
  const { runTriage, triageLoading } = useStore();
  const { register, control, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { arrivalMode: 'AMBULANCE', symptoms: [{ value: '' }] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'symptoms' });

  const onSubmit = async (data: FormValues) => {
    const result = await runTriage({
      patientId:        data.patientId,
      age:              data.age,
      painLevel:        data.painLevel,
      arrivalMode:      data.arrivalMode,
      symptoms:         data.symptoms.map(s => s.value).filter(Boolean),
      existingDiseases: data.existingDiseases.split(',').map(s => s.trim()).filter(Boolean),
      medicalHistory:   data.medicalHistory.split(',').map(s => s.trim()).filter(Boolean),
      allergies:        data.allergies.split(',').map(s => s.trim()).filter(Boolean),
      vitalSigns: {
        heartRate:        data.heartRate || undefined,
        bloodPressure:    data.bloodPressure || undefined,
        oxygenSaturation: data.oxygenSaturation || undefined,
        temperature:      data.temperature || undefined,
        respiratoryRate:  data.respiratoryRate || undefined,
        gcsScore:         data.gcsScore || undefined,
      },
    });
    onResult(result);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className={label}>Patient ID *</label>
          <input {...register('patientId')} className={input} placeholder="pat-xxx" />
          {errors.patientId && <p className="text-red-400 text-xs mt-1">{errors.patientId.message}</p>}
        </div>
        <div>
          <label className={label}>Age *</label>
          <input type="number" {...register('age')} className={input} />
        </div>
        <div>
          <label className={label}>Pain Level (0–10) *</label>
          <input type="number" {...register('painLevel')} className={input} min={0} max={10} />
        </div>
      </div>

      <div>
        <label className={label}>Arrival Mode *</label>
        <select {...register('arrivalMode')} className={input}>
          {['AMBULANCE','WALK_IN','HELICOPTER','POLICE','TRANSFER'].map(m => (
            <option key={m} value={m}>{m.replace('_',' ')}</option>
          ))}
        </select>
      </div>

      {/* Symptoms */}
      <div>
        <label className={label}>Symptoms *</label>
        <div className="space-y-2">
          {fields.map((f, i) => (
            <div key={f.id} className="flex gap-2">
              <input {...register(`symptoms.${i}.value`)} className={`${input} flex-1`} placeholder="e.g. chest pain" />
              {fields.length > 1 && (
                <button type="button" onClick={() => remove(i)} className="text-red-400 hover:text-red-300 text-sm px-2">✕</button>
              )}
            </div>
          ))}
        </div>
        <button type="button" onClick={() => append({ value: '' })} className="mt-2 text-xs text-brand-400 hover:text-brand-300">+ Add symptom</button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className={label}>Existing Diseases (comma-sep)</label>
          <input {...register('existingDiseases')} className={input} placeholder="diabetes, hypertension" />
        </div>
        <div>
          <label className={label}>Medical History (comma-sep)</label>
          <input {...register('medicalHistory')} className={input} placeholder="prior surgery" />
        </div>
        <div>
          <label className={label}>Allergies (comma-sep)</label>
          <input {...register('allergies')} className={input} placeholder="penicillin" />
        </div>
      </div>

      {/* Vitals */}
      <div>
        <p className="text-xs text-gray-400 mb-2 uppercase tracking-wide">Vital Signs (optional)</p>
        <div className="grid grid-cols-3 gap-4">
          {[
            { name: 'heartRate',        label: 'Heart Rate (bpm)',   type: 'number' },
            { name: 'bloodPressure',    label: 'Blood Pressure',     type: 'text', placeholder: '120/80' },
            { name: 'oxygenSaturation', label: 'SpO₂ (%)',           type: 'number' },
            { name: 'temperature',      label: 'Temperature (°C)',   type: 'number' },
            { name: 'respiratoryRate',  label: 'Resp. Rate (/min)',  type: 'number' },
            { name: 'gcsScore',         label: 'GCS Score (3–15)',   type: 'number' },
          ].map(f => (
            <div key={f.name}>
              <label className={label}>{f.label}</label>
              <input type={f.type} {...register(f.name as any)} className={input} placeholder={f.placeholder} />
            </div>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={triageLoading}
        className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors"
      >
        {triageLoading ? <><Spinner size="sm" /> Analysing…</> : '🚨 Run Triage Assessment'}
      </button>
    </form>
  );
}
