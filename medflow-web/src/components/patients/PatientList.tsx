import { useState } from 'react';
import { Patient } from '../../types/patient';
import { usePatientStore } from '../../store/patientStore';
import PatientForm from './PatientForm';

interface Props {
  patients: Patient[];
}

export default function PatientList({ patients }: Props) {
  const { update, remove } = usePatientStore();
  const [editing, setEditing] = useState<Patient | null>(null);

  if (patients.length === 0)
    return <p className="text-center text-gray-400 py-12">No patients found.</p>;

  return (
    <>
      {editing && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-lg">
            <h2 className="text-lg font-semibold mb-4">Edit Patient</h2>
            <PatientForm
              initial={editing}
              onSubmit={async (data) => { await update(editing.id, data); setEditing(null); }}
              onCancel={() => setEditing(null)}
            />
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              {['Name', 'DOB', 'Gender', 'Email', 'Phone', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {patients.map(p => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{p.firstName} {p.lastName}</td>
                <td className="px-4 py-3 text-gray-500">{new Date(p.dateOfBirth).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-gray-500 capitalize">{p.gender.toLowerCase()}</td>
                <td className="px-4 py-3 text-gray-500">{p.email ?? '—'}</td>
                <td className="px-4 py-3 text-gray-500">{p.phone ?? '—'}</td>
                <td className="px-4 py-3 flex gap-2 justify-end">
                  <button onClick={() => setEditing(p)}
                    className="text-brand-600 hover:underline text-xs">Edit</button>
                  <button onClick={() => remove(p.id)}
                    className="text-red-500 hover:underline text-xs">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
