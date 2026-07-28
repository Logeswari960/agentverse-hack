import { useForm, useFieldArray } from 'react-hook-form';
import { motion } from 'framer-motion';
import { useStore } from '../../store';
import { Spinner, Card } from '../layout/UI';
import type { AlertResult } from '../../types';

const inp = 'w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-brand-500';
const lbl = 'block text-xs text-gray-400 mb-1';

export function AlertForm({ onResult }: { onResult: (r: AlertResult) => void }) {
  const { sendAlert, commLoading } = useStore();
  const { register, control, handleSubmit } = useForm({
    defaultValues: {
      alertType: 'EMERGENCY',
      priority: 1,
      message: '',
      channels: 'PUSH,SMS',
      recipients: [{ id: '', name: '', role: 'doctor', phone: '', email: '' }],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'recipients' });

  const onSubmit = async (data: any) => {
    const result = await sendAlert({
      alertType: data.alertType,
      priority:  Number(data.priority),
      message:   data.message,
      channels:  data.channels.split(',').map((c: string) => c.trim()).filter(Boolean),
      recipients: data.recipients.map((r: any) => ({
        id:      r.id || `rec-${Date.now()}`,
        name:    r.name,
        role:    r.role,
        contact: { phone: r.phone || undefined, email: r.email || undefined },
      })),
    });
    onResult(result);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div><label className={lbl}>Alert Type *</label><input {...register('alertType')} className={inp} /></div>
        <div>
          <label className={lbl}>Priority (1=highest)</label>
          <select {...register('priority')} className={inp}>
            {[1,2,3,4,5].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div><label className={lbl}>Channels (comma-sep)</label><input {...register('channels')} className={inp} placeholder="PUSH,SMS,EMAIL" /></div>
      </div>
      <div>
        <label className={lbl}>Message *</label>
        <textarea {...register('message')} rows={3} className={inp} placeholder="Emergency alert message…" required />
      </div>
      <div>
        <p className="text-xs text-gray-400 mb-2 uppercase tracking-wide">Recipients</p>
        <div className="space-y-2">
          {fields.map((f, i) => (
            <div key={f.id} className="grid grid-cols-5 gap-2 items-end">
              <div><label className={lbl}>ID</label><input {...register(`recipients.${i}.id`)} className={inp} placeholder="staff-id" /></div>
              <div><label className={lbl}>Name</label><input {...register(`recipients.${i}.name`)} className={inp} /></div>
              <div>
                <label className={lbl}>Role</label>
                <select {...register(`recipients.${i}.role`)} className={inp}>
                  {['doctor','nurse','icu team','ambulance','pharmacy','laboratory'].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div><label className={lbl}>Phone</label><input {...register(`recipients.${i}.phone`)} className={inp} /></div>
              <div className="flex gap-2 items-end">
                <div className="flex-1"><label className={lbl}>Email</label><input {...register(`recipients.${i}.email`)} className={inp} /></div>
                {fields.length > 1 && <button type="button" onClick={() => remove(i)} className="text-red-400 text-sm pb-2">✕</button>}
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => append({ id: '', name: '', role: 'nurse', phone: '', email: '' })}
          className="mt-2 text-xs text-brand-400 hover:text-brand-300">+ Add recipient</button>
      </div>
      <button type="submit" disabled={commLoading}
        className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2">
        {commLoading ? <><Spinner size="sm" /> Sending…</> : '📡 Send Alert'}
      </button>
    </form>
  );
}

export function AlertLog({ results }: { results: AlertResult[] }) {
  if (!results.length) return null;
  return (
    <div className="space-y-3">
      {results.map((a, idx) => (
        <motion.div key={idx} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-gray-400">Alert ID</p>
              <p className="text-xs font-mono text-gray-300">{a.alertId}</p>
            </div>
            <div className="space-y-1">
              {a.results.map((r, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">{r.recipientId} · {r.channel}</span>
                  <span className={r.status === 'SENT' ? 'text-green-400' : 'text-red-400'}>{r.status}</span>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
