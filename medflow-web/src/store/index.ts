import { create } from 'zustand';
import { triageApi, teamApi, resourceApi, riskApi, commApi, opsApi, patientsApi } from '../api';
import type {
  TriageResult, TriageRequest,
  TeamResult, TeamRequest,
  HospitalResource, ResourceSummary,
  PatientRiskResult,
  AlertInput, AlertResult,
  OpsSnapshotInput, OpsInsightResult,
  Patient,
} from '../types';

interface AppState {
  // ─── Triage ────────────────────────────────────────────────────────────────
  triageQueue:    TriageResult[];
  triageStats:    { triageCategory: string; _count: { id: number } }[];
  latestTriage:   TriageResult | null;
  triageLoading:  boolean;
  fetchTriageQueue:  () => Promise<void>;
  fetchTriageStats:  () => Promise<void>;
  runTriage:         (req: TriageRequest) => Promise<TriageResult>;
  confirmTriage:     (id: string, by: string) => Promise<void>;

  // ─── Team ──────────────────────────────────────────────────────────────────
  teamPending:    TeamResult[];
  latestTeam:     TeamResult | null;
  teamLoading:    boolean;
  fetchTeamPending:  () => Promise<void>;
  runTeam:           (req: TeamRequest) => Promise<TeamResult>;
  decideTeam:        (id: string, status: string, by: string) => Promise<void>;

  // ─── Resources ─────────────────────────────────────────────────────────────
  resources:      HospitalResource[];
  resourceSummary: ResourceSummary;
  resourceLoading: boolean;
  fetchResources:    () => Promise<void>;
  fetchResourceSummary: () => Promise<void>;
  createResource:    (data: Partial<HospitalResource>) => Promise<void>;
  updateResource:    (id: string, data: Partial<HospitalResource>) => Promise<void>;
  deleteResource:    (id: string) => Promise<void>;

  // ─── Risk ──────────────────────────────────────────────────────────────────
  latestRisk:     PatientRiskResult | null;
  riskLoading:    boolean;
  runRisk:        (data: unknown) => Promise<PatientRiskResult>;

  // ─── Comm ──────────────────────────────────────────────────────────────────
  alerts:         AlertResult[];
  commLoading:    boolean;
  sendAlert:      (data: AlertInput) => Promise<AlertResult>;

  // ─── Ops ───────────────────────────────────────────────────────────────────
  latestOps:      OpsInsightResult | null;
  opsLoading:     boolean;
  runOps:         (data: OpsSnapshotInput) => Promise<OpsInsightResult>;

  // ─── Patients ──────────────────────────────────────────────────────────────
  patients:       Patient[];
  patientsLoading: boolean;
  fetchPatients:  () => Promise<void>;
  createPatient:  (data: Partial<Patient>) => Promise<void>;
  updatePatient:  (id: string, data: Partial<Patient>) => Promise<void>;
  deletePatient:  (id: string) => Promise<void>;

  // ─── Global error ──────────────────────────────────────────────────────────
  error: string | null;
  clearError: () => void;
}

export const useStore = create<AppState>((set) => ({
  // ─── Triage ────────────────────────────────────────────────────────────────
  triageQueue: [], triageStats: [], latestTriage: null, triageLoading: false,

  fetchTriageQueue: async () => {
    set({ triageLoading: true });
    try { set({ triageQueue: await triageApi.getQueue() }); }
    catch (e) { set({ error: String(e) }); }
    finally { set({ triageLoading: false }); }
  },

  fetchTriageStats: async () => {
    try { set({ triageStats: await triageApi.getStats() }); }
    catch { /* non-critical */ }
  },

  runTriage: async (req) => {
    set({ triageLoading: true });
    try {
      const result = await triageApi.assess(req);
      set(s => ({ latestTriage: result, triageQueue: [result, ...s.triageQueue] }));
      return result;
    } catch (e) { set({ error: String(e) }); throw e; }
    finally { set({ triageLoading: false }); }
  },

  confirmTriage: async (id, by) => {
    try {
      const updated = await triageApi.confirm(id, by);
      set(s => ({ triageQueue: s.triageQueue.map(t => t.assessmentId === id ? updated : t) }));
    } catch (e) { set({ error: String(e) }); }
  },

  // ─── Team ──────────────────────────────────────────────────────────────────
  teamPending: [], latestTeam: null, teamLoading: false,

  fetchTeamPending: async () => {
    set({ teamLoading: true });
    try { set({ teamPending: await teamApi.getPending() }); }
    catch (e) { set({ error: String(e) }); }
    finally { set({ teamLoading: false }); }
  },

  runTeam: async (req) => {
    set({ teamLoading: true });
    try {
      const result = await teamApi.recommend(req);
      set({ latestTeam: result });
      return result;
    } catch (e) { set({ error: String(e) }); throw e; }
    finally { set({ teamLoading: false }); }
  },

  decideTeam: async (id, status, by) => {
    try {
      await teamApi.decide(id, status, by);
      set(s => ({ teamPending: s.teamPending.filter(t => t.recommendationId !== id) }));
    } catch (e) { set({ error: String(e) }); }
  },

  // ─── Resources ─────────────────────────────────────────────────────────────
  resources: [], resourceSummary: {}, resourceLoading: false,

  fetchResources: async () => {
    set({ resourceLoading: true });
    try { set({ resources: await resourceApi.getAll() }); }
    catch (e) { set({ error: String(e) }); }
    finally { set({ resourceLoading: false }); }
  },

  fetchResourceSummary: async () => {
    try { set({ resourceSummary: await resourceApi.getSummary() }); }
    catch { /* non-critical */ }
  },

  createResource: async (data) => {
    const r = await resourceApi.create(data);
    set(s => ({ resources: [r, ...s.resources] }));
  },

  updateResource: async (id, data) => {
    const r = await resourceApi.update(id, data);
    set(s => ({ resources: s.resources.map(x => x.id === id ? r : x) }));
  },

  deleteResource: async (id) => {
    await resourceApi.remove(id);
    set(s => ({ resources: s.resources.filter(x => x.id !== id) }));
  },

  // ─── Risk ──────────────────────────────────────────────────────────────────
  latestRisk: null, riskLoading: false,

  runRisk: async (data) => {
    set({ riskLoading: true });
    try {
      const result = await riskApi.assess(data);
      set({ latestRisk: result });
      return result;
    } catch (e) { set({ error: String(e) }); throw e; }
    finally { set({ riskLoading: false }); }
  },

  // ─── Comm ──────────────────────────────────────────────────────────────────
  alerts: [], commLoading: false,

  sendAlert: async (data) => {
    set({ commLoading: true });
    try {
      const result = await commApi.send(data);
      set(s => ({ alerts: [result, ...s.alerts] }));
      return result;
    } catch (e) { set({ error: String(e) }); throw e; }
    finally { set({ commLoading: false }); }
  },

  // ─── Ops ───────────────────────────────────────────────────────────────────
  latestOps: null, opsLoading: false,

  runOps: async (data) => {
    set({ opsLoading: true });
    try {
      const result = await opsApi.analyze(data);
      set({ latestOps: result });
      return result;
    } catch (e) { set({ error: String(e) }); throw e; }
    finally { set({ opsLoading: false }); }
  },

  // ─── Patients ──────────────────────────────────────────────────────────────
  patients: [], patientsLoading: false,

  fetchPatients: async () => {
    set({ patientsLoading: true });
    try { set({ patients: await patientsApi.getAll() }); }
    catch (e) { set({ error: String(e) }); }
    finally { set({ patientsLoading: false }); }
  },

  createPatient: async (data) => {
    const p = await patientsApi.create(data);
    set(s => ({ patients: [p, ...s.patients] }));
  },

  updatePatient: async (id, data) => {
    const p = await patientsApi.update(id, data);
    set(s => ({ patients: s.patients.map(x => x.id === id ? p : x) }));
  },

  deletePatient: async (id) => {
    await patientsApi.remove(id);
    set(s => ({ patients: s.patients.filter(x => x.id !== id) }));
  },

  // ─── Global ────────────────────────────────────────────────────────────────
  error: null,
  clearError: () => set({ error: null }),
}));
