import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import { SectionHeader, Spinner, EmptyState } from '../components/layout/UI';
import type { Patient } from '../types';

const schema = z.object({
  firstName:   z.string().min(1),
  lastName:    z.string().min(1),
  dateOfBirth: z.string().min(1),
  gender:      z.enum(['MALE', 'FEMALE', 'OTHER']),
  email:       z.string().email().optional().or(z.literal('')),
  phone:       z.string().optional(),
  address:     z.string().optional(),
});
type F = z.infer<typeof schema>;

const inp = 'w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-brand-500';
const lbl = 'block text-xs text-gray-400 mb-1';

function PatientFormModal({ initial, onSubmit, onClose }: {
  initial?: Patient;
  onSubmit: (d: F) => Promise<void>;
  onClose: () => void;
}) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? { ...initial, dateOfBirth: initial.dateOfBirth.slice(0, 10), email: initial.email ?? '' }
      : { gender: 'MALE' },
  });

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-lg shadow-2xl">
        <h2 className="text-base font-semibold text-white mb-4">{initial ? 'Edit Patient' : 'New Patient'}</h2>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className={lbl}>First Name *</label><input {...register('firstName')} className={inp} />{errors.firstName && <p className="text-red-400 text-xs mt-1">{errors.firstName.message}</p>}</div>
            <div><label className={lbl}>Last Name *</label><input {...register('lastName')} className={inp} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className={lbl}>Date of Birth *</label><input type="date" {...register('dateOfBirth')} className={inp} /></div>
            <div>
              <label className={lbl}>Gender *</label>
              <select {...register('gender')} className={inp}>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>
          <div><label className={lbl}>Email</label><input type="email" {...register('email')} className={inp} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className={lbl}>Phone</label><input {...register('phone')} className={inp} /></div>
            <div><label className={lbl}>Address</label><input {...register('address')} className={inp} /></div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-700">Cancel</button>
            <button type="submit" disabled={isSubmitting}
              className="px-4 py-2 text-sm rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white flex items-center gap-2">
              {isSubmitting ? <Spinner size="sm" /> : null}{initial ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function PatientsPage() {
  const { patients, patientsLoading, fetchPatients, createPatient, updatePatient, deletePatient } = useStore();
  const [modal, setModal] = useState<'create' | Patient | null>(null);

  useEffect(() => { fetchPatients(); }, []);

  const handleSubmit = async (data: F) => {
    const payload = { ...data, dateOfBirth: new Date(data.dateOfBirth).toISOString() };
    if (modal === 'create') await createPatient(payload);
    else if (modal) await updatePatient((modal as Patient).id, payload);
    setModal(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <SectionHeader title="🧑‍🤝‍🧑 Patients" sub="Manage all registered patients" />
        <button onClick={() => setModal('create')}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg">
          + Add Patient
        </button>
      </div>

      {modal && (
        <PatientFormModal
          initial={modal === 'create' ? undefined : modal as Patient}
          onSubmit={handleSubmit}
          onClose={() => setModal(null)}
        />
      )}

      {patientsLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : patients.length === 0 ? (
        <EmptyState message="No patients registered yet" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-700">
          <table className="min-w-full divide-y divide-gray-700 text-sm">
            <thead className="bg-gray-800">
              <tr>
                {['Name', 'DOB', 'Gender', 'Email', 'Phone', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 bg-gray-900">
              {patients.map(p => (
                <tr key={p.id} className="hover:bg-gray-800 transition-colors">
                  <td className="px-4 py-3 font-medium text-white">{p.firstName} {p.lastName}</td>
                  <td className="px-4 py-3 text-gray-400">{new Date(p.dateOfBirth).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-gray-400 capitalize">{p.gender.toLowerCase()}</td>
                  <td className="px-4 py-3 text-gray-400">{p.email ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-400">{p.phone ?? '—'}</td>
                  <td className="px-4 py-3 flex gap-3">
                    <button onClick={() => setModal(p)} className="text-xs text-brand-400 hover:text-brand-300">Edit</button>
                    <button onClick={() => deletePatient(p.id)} className="text-xs text-red-400 hover:text-red-300">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
