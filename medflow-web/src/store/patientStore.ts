import { create } from 'zustand';
import { Patient, CreatePatientInput, UpdatePatientInput } from '../types/patient';
import { patientsApi } from '../api/patients';

interface PatientState {
  patients: Patient[];
  loading: boolean;
  error: string | null;
  fetchAll: () => Promise<void>;
  create: (data: CreatePatientInput) => Promise<void>;
  update: (id: string, data: UpdatePatientInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export const usePatientStore = create<PatientState>((set) => ({
  patients: [],
  loading: false,
  error: null,

  fetchAll: async () => {
    set({ loading: true, error: null });
    try {
      const patients = await patientsApi.getAll();
      set({ patients });
    } catch {
      set({ error: 'Failed to load patients' });
    } finally {
      set({ loading: false });
    }
  },

  create: async (data) => {
    const patient = await patientsApi.create(data);
    set(s => ({ patients: [patient, ...s.patients] }));
  },

  update: async (id, data) => {
    const updated = await patientsApi.update(id, data);
    set(s => ({ patients: s.patients.map(p => p.id === id ? updated : p) }));
  },

  remove: async (id) => {
    await patientsApi.remove(id);
    set(s => ({ patients: s.patients.filter(p => p.id !== id) }));
  },
}));
