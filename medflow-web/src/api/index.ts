import api from './axios';
import type {
  TriageRequest, TriageResult,
  TeamRequest, TeamResult,
  HospitalResource, ResourceSummary,
  PatientRiskResult,
  AlertInput, AlertResult,
  OpsSnapshotInput, OpsInsightResult,
  Patient,
} from '../types';

// ─── Triage ───────────────────────────────────────────────────────────────────
export const triageApi = {
  assess:     (data: TriageRequest)                    => api.post<TriageResult>('/api/triage/assess', data).then(r => r.data),
  confirm:    (assessmentId: string, confirmedBy: string) => api.post<TriageResult>('/api/triage/confirm', { assessmentId, confirmedBy }).then(r => r.data),
  getQueue:   ()                                       => api.get<TriageResult[]>('/api/triage/queue').then(r => r.data),
  getPending: ()                                       => api.get<TriageResult[]>('/api/triage/pending').then(r => r.data),
  getStats:   ()                                       => api.get<{ triageCategory: string; _count: { id: number } }[]>('/api/triage/stats').then(r => r.data),
  getById:    (id: string)                             => api.get<TriageResult>(`/api/triage/${id}`).then(r => r.data),
};

// ─── Team ─────────────────────────────────────────────────────────────────────
export const teamApi = {
  recommend: (data: TeamRequest)                                                => api.post<TeamResult>('/api/team/recommend', data).then(r => r.data),
  decide:    (recommendationId: string, status: string, decidedBy: string)      => api.post<TeamResult>('/api/team/decide', { recommendationId, status, decidedBy }).then(r => r.data),
  getPending: ()                                                                 => api.get<TeamResult[]>('/api/team/pending').then(r => r.data),
  getDoctors: ()                                                                 => api.get('/api/team/doctors').then(r => r.data),
  getNurses:  ()                                                                 => api.get('/api/team/nurses').then(r => r.data),
};

// ─── Resources ────────────────────────────────────────────────────────────────
export const resourceApi = {
  getAll:    (type?: string, status?: string) => api.get<HospitalResource[]>('/api/resources', { params: { type, status } }).then(r => r.data),
  getSummary: ()                              => api.get<ResourceSummary>('/api/resources/summary').then(r => r.data),
  create:    (data: Partial<HospitalResource>) => api.post<HospitalResource>('/api/resources', data).then(r => r.data),
  update:    (id: string, data: Partial<HospitalResource>) => api.patch<HospitalResource>(`/api/resources/${id}`, data).then(r => r.data),
  remove:    (id: string)                     => api.delete(`/api/resources/${id}`),
};

// ─── Patient Risk ─────────────────────────────────────────────────────────────
export const riskApi = {
  assess: (data: unknown) => api.post<PatientRiskResult>('/api/patient-risk/assess', data).then(r => r.data),
};

// ─── Emergency Comm ───────────────────────────────────────────────────────────
export const commApi = {
  send:       (data: AlertInput)  => api.post<AlertResult>('/api/comm/alerts', data).then(r => r.data),
  getAlerts:  ()                  => api.get('/api/comm/alerts').then(r => r.data),
  getAlert:   (id: string)        => api.get(`/api/comm/alerts/${id}`).then(r => r.data),
};

// ─── Hospital Ops ─────────────────────────────────────────────────────────────
export const opsApi = {
  analyze: (data: OpsSnapshotInput) => api.post<OpsInsightResult>('/api/ops-intel/analyze', data).then(r => r.data),
};

// ─── Patients ─────────────────────────────────────────────────────────────────
export const patientsApi = {
  getAll:  ()                          => api.get<Patient[]>('/api/patients').then(r => r.data),
  create:  (data: Partial<Patient>)    => api.post<Patient>('/api/patients', data).then(r => r.data),
  update:  (id: string, data: Partial<Patient>) => api.patch<Patient>(`/api/patients/${id}`, data).then(r => r.data),
  remove:  (id: string)                => api.delete(`/api/patients/${id}`),
};
