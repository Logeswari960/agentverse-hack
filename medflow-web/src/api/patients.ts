import api from './axios';
import { Patient, CreatePatientInput, UpdatePatientInput } from '../types/patient';

const BASE = '/api/patients';

export const patientsApi = {
  getAll: ()                              => api.get<Patient[]>(BASE).then(r => r.data),
  getOne: (id: string)                    => api.get<Patient>(`${BASE}/${id}`).then(r => r.data),
  create: (data: CreatePatientInput)      => api.post<Patient>(BASE, data).then(r => r.data),
  update: (id: string, data: UpdatePatientInput) => api.patch<Patient>(`${BASE}/${id}`, data).then(r => r.data),
  remove: (id: string)                    => api.delete(`${BASE}/${id}`),
};
