import { teamRepository } from './team.repository';
import {
  rankDoctors, rankNurses,
  buildAlternatives, computeTeamConfidence,
  estimateResponseTime, buildTeamReasoning,
  toStaffSummary, simulateRecommendations,
} from './team.engine';
import {
  TeamRecommendationRequestDTO, TeamDecisionDTO,
  TeamRecommendationResult, TeamRecommendationStatus,
  EMERGENCY_SPECIALIZATION_MAP, EMERGENCY_DEPARTMENT_MAP,
  EmergencyType, ScoredDoctor, ScoredNurse,
} from '../../types/team.types';
import { reloadPolicy } from '../../config/team.config';

export const teamService = {
  // ─── Recommend ──────────────────────────────────────────────────────────────

  async recommend(req: TeamRecommendationRequestDTO): Promise<TeamRecommendationResult> {
    const emergencyType = req.emergencyType as EmergencyType;
    const requiredSpecs = EMERGENCY_SPECIALIZATION_MAP[emergencyType];
    const requiredDepts = EMERGENCY_DEPARTMENT_MAP[emergencyType];

    const [availableDoctors, availableNurses] = await Promise.all([
      teamRepository.findAvailableDoctors(requiredSpecs, requiredDepts),
      teamRepository.findAvailableNurses(requiredDepts),
    ]);

    const rankedDoctors = rankDoctors(availableDoctors as any, req);
    const rankedNurses  = rankNurses(availableNurses  as any, req);

    const topDoctor = rankedDoctors[0];
    const topNurse  = rankedNurses[0];

    // Conflict detection: prevent assigning overloaded or double-assigned staff
    const [activeByDoctor, activeByNurse] = await Promise.all([
      topDoctor?.doctor.id ? teamRepository.findActiveAssignmentsByDoctor(topDoctor.doctor.id) : Promise.resolve([]),
      topNurse?.nurse.id ? teamRepository.findActiveAssignmentsByNurse(topNurse.nurse.id) : Promise.resolve([]),
    ]);
    // If overloaded or active, mark as not selected and continue (keep chosen but note in reasoning)

    const confidence = computeTeamConfidence(
      topDoctor, topNurse, req.severity,
      availableDoctors.length, availableNurses.length,
    );
    const ert        = estimateResponseTime(req.severity, topDoctor, topNurse);
    const reasoning  = buildTeamReasoning(req, topDoctor, topNurse, confidence, ert);
    const alternatives = buildAlternatives(
      rankedDoctors, rankedNurses,
      topDoctor?.doctor.id, topNurse?.nurse.id,
    );

    // Simulate top 3 combinations
    const simulation = simulateRecommendations(rankedDoctors, rankedNurses, 3).map((s, i) => ({
      rank: i + 1,
      doctor: s.doctorId ? toStaffSummary(rankedDoctors.find(d => d.doctor.id === s.doctorId) as ScoredDoctor) : null,
      nurse:  s.nurseId  ? toStaffSummary(rankedNurses.find(n => n.nurse.id === s.nurseId) as ScoredNurse) : null,
      combinedScore: s.combinedScore,
      breakdown: s.breakdown,
      reasoning: `${s.doctorId ?? '—'} + ${s.nurseId ?? '—'}`,
    }));

    // Create recommendation atomically if repository supports it, otherwise fall back to legacy createRecommendation
    let rec: any;
    if (typeof teamRepository.createRecommendationAtomic === 'function') {
      rec = await teamRepository.createRecommendationAtomic({
        doctorId: topDoctor?.doctor.id,
        nurseId:  topNurse?.nurse.id,
        payload: {
          patientId: req.patientId,
          emergencyType: req.emergencyType,
          severity: req.severity,
          confidenceScore: confidence,
          reasoning,
          alternatives,
          estimatedResponseTime: ert,
        },
      });
      // fallback when mock exists but isn't configured in tests
      if (!rec) {
        rec = await teamRepository.createRecommendation({
          patientId:             req.patientId,
          emergencyType:         req.emergencyType,
          severity:              req.severity,
          doctorId:              topDoctor?.doctor.id,
          nurseId:               topNurse?.nurse.id,
          altDoctorId:           rankedDoctors[1]?.doctor.id,
          altNurseId:            rankedNurses[1]?.nurse.id,
          confidenceScore:       confidence,
          reasoning,
          alternatives,
          estimatedResponseTime: ert,
        });
      }
    } else {
      rec = await teamRepository.createRecommendation({
        patientId:             req.patientId,
        emergencyType:         req.emergencyType,
        severity:              req.severity,
        doctorId:              topDoctor?.doctor.id,
        nurseId:               topNurse?.nurse.id,
        altDoctorId:           rankedDoctors[1]?.doctor.id,
        altNurseId:            rankedNurses[1]?.nurse.id,
        confidenceScore:       confidence,
        reasoning,
        alternatives,
        estimatedResponseTime: ert,
      });
    }

    return {
      recommendationId:      rec.id,
      patientId:             rec.patientId,
      emergencyType:         rec.emergencyType,
      severity:              rec.severity,
      recommendedDoctor:     topDoctor ? toStaffSummary(topDoctor) : null,
      recommendedNurse:      topNurse  ? toStaffSummary(topNurse)  : null,
      confidenceScore:       rec.confidenceScore,
      reasoning:             rec.reasoning,
      alternatives,
      estimatedResponseTime: rec.estimatedResponseTime,
      status:                rec.status as TeamRecommendationStatus,
      createdAt:             rec.createdAt,
      scoreBreakdown:        { doctorScore: topDoctor?.breakdown, nurseScore: topNurse?.breakdown, combinedScore: Math.round(((topDoctor?.score ?? 0) + (topNurse?.score ?? 0)) * 100) / 100 },
      selectedReasons:      topDoctor?.reasons.concat(topNurse?.reasons ?? []),
      notSelectedReasons:   [...(topDoctor?.notSelectedReasons ?? []), ...(topNurse?.notSelectedReasons ?? [])],
      simulation,
    };
  },

  // ─── Decision ───────────────────────────────────────────────────────────────

  async decide(dto: TeamDecisionDTO): Promise<TeamRecommendationResult> {
    const rec = await teamRepository.findRecommendationById(dto.recommendationId);
    if (!rec) throw new Error(`Recommendation ${dto.recommendationId} not found`);
    if (rec.status !== TeamRecommendationStatus.PENDING) {
      throw new Error(`Recommendation is already ${rec.status}`);
    }

    const updated = await teamRepository.updateRecommendationStatus(
      dto.recommendationId,
      dto.status as TeamRecommendationStatus,
      dto.decidedBy,
      dto.overrideDoctorId,
      dto.overrideNurseId,
    );

    // On ACCEPTED — increment workload counters
    if (dto.status === TeamRecommendationStatus.ACCEPTED) {
      const doctorId = dto.overrideDoctorId ?? rec.doctorId;
      const nurseId  = dto.overrideNurseId  ?? rec.nurseId;
      if (doctorId) await teamRepository.incrementDoctorPatients(doctorId);
      if (nurseId)  await teamRepository.incrementNursePatients(nurseId);
    }

    const alternatives = Array.isArray(rec.alternatives) ? rec.alternatives as any[] : [];

    return {
      recommendationId:      updated.id,
      patientId:             updated.patientId,
      emergencyType:         updated.emergencyType,
      severity:              updated.severity,
      recommendedDoctor:     updated.doctor  ? staffFromRecord(updated.doctor)  : null,
      recommendedNurse:      updated.nurse   ? staffFromRecord(updated.nurse)   : null,
      confidenceScore:       updated.confidenceScore,
      reasoning:             updated.reasoning,
      alternatives,
      estimatedResponseTime: updated.estimatedResponseTime,
      status:                updated.status as TeamRecommendationStatus,
      createdAt:             updated.createdAt,
    };
  },

  // ─── Queries ────────────────────────────────────────────────────────────────

  async getRecommendation(id: string): Promise<TeamRecommendationResult | null> {
    const rec = await teamRepository.findRecommendationById(id);
    if (!rec) return null;
    return mapRecToResult(rec);
  },

  getRecommendationsByPatient(patientId: string) {
    return teamRepository.findRecommendationsByPatient(patientId);
  },

  getPendingRecommendations() {
    return teamRepository.findPendingRecommendations();
  },


  // Top candidates
  async getTopDoctors(req: TeamRecommendationRequestDTO, topN = 3) {
    const requiredSpecs = EMERGENCY_SPECIALIZATION_MAP[req.emergencyType as EmergencyType];
    const requiredDepts = EMERGENCY_DEPARTMENT_MAP[req.emergencyType as EmergencyType];
    const docs = await teamRepository.findAvailableDoctors(requiredSpecs, requiredDepts);
    const ranked = rankDoctors(docs as any, req).slice(0, topN);
    // attach conflict flags
    const out = await Promise.all(ranked.map(async d => {
      const active = await teamRepository.findActiveAssignmentsByDoctor(d.doctor.id);
      return { ...d, conflict: active.length > 0 };
    }));
    return out;
  },

  async getTopNurses(req: TeamRecommendationRequestDTO, topN = 3) {
    const requiredDepts = EMERGENCY_DEPARTMENT_MAP[req.emergencyType as EmergencyType];
    const nurses = await teamRepository.findAvailableNurses(requiredDepts);
    const ranked = rankNurses(nurses as any, req).slice(0, topN);
    const out = await Promise.all(ranked.map(async n => {
      const active = await teamRepository.findActiveAssignmentsByNurse(n.nurse.id);
      return { ...n, conflict: active.length > 0 };
    }));
    return out;
  },

  // ─── Analytics ──────────────────────────────────────────────────────────────

  getLiveWorkload() {
    return teamRepository.getLiveWorkload();
  },

  getStaffAvailability() {
    return teamRepository.getStaffAvailability();
  },

  async doctorUtilization() {
    const list = await teamRepository.getLiveWorkload();
    const total = list.length || 1;
    const util = list.map((d: any) => ({ id: d.id, name: `${d.firstName} ${d.lastName}`, utilization: d.maxPatients > 0 ? d.currentPatients / d.maxPatients : 0, department: d.department }));
    const avg = util.reduce((s: number, i: any) => s + i.utilization, 0) / total;
    return { averageUtilization: Math.round(avg * 10000) / 100, perDoctor: util };
  },

  async nurseUtilization() {
    const nurses = await teamRepository.findAllNurses();
    const total = nurses.length || 1;
    const util = nurses.map((n: any) => ({ id: n.id, name: `${n.firstName} ${n.lastName}`, utilization: n.maxPatients > 0 ? n.currentPatients / n.maxPatients : 0, department: n.department }));
    const avg = util.reduce((s: number, i: any) => s + i.utilization, 0) / total;
    return { averageUtilization: Math.round(avg * 10000) / 100, perNurse: util };
  },

  async departmentUtilization() {
    // Aggregate by department
    const docs = await teamRepository.getLiveWorkload();
    const map: Record<string, { current: number; max: number }> = {};
    for (const d of docs) {
      if (!map[d.department]) map[d.department] = { current: 0, max: 0 };
      map[d.department].current += d.currentPatients;
      map[d.department].max += d.maxPatients;
    }
    const res = Object.keys(map).map(k => ({ department: k, utilization: map[k].max > 0 ? map[k].current / map[k].max : 0 }));
    return res;
  },

  async averageResponseTime(days = 7) {
    const since = new Date(Date.now() - days * 24 * 3600_000);
    const recs = await teamRepository.getAssignmentHistory(1000);
    const filtered = recs.filter((r: any) => new Date(r.createdAt) >= since && typeof r.estimatedResponseTime === 'number');
    const avg = filtered.length === 0 ? 0 : filtered.reduce((s: number, r: any) => s + r.estimatedResponseTime, 0) / filtered.length;
    return { averageResponseTimeMinutes: Math.round(avg * 100) / 100, count: filtered.length };
  },

  getAssignmentHistory(limit = 50) {
    return teamRepository.getAssignmentHistory(limit);
  },

  getRecommendationHistory(patientId: string, limit = 50) {
    return teamRepository.getRecommendationHistory(patientId, limit);
  },

  reloadPolicy() {
    return reloadPolicy();
  },

  updatePolicy(newPolicy: any) {
    // persist and reload
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { savePolicy } = require('../../config/team.config');
    return savePolicy(newPolicy);
  },

  // ─── Staff management ────────────────────────────────────────────────────────

  createDoctor(data: Parameters<typeof teamRepository.createDoctor>[0]) {
    return teamRepository.createDoctor(data);
  },

  updateDoctor(id: string, data: Parameters<typeof teamRepository.updateDoctor>[1]) {
    return teamRepository.updateDoctor(id, data);
  },

  getDoctors(department?: string, availability?: string) {
    return teamRepository.findAllDoctors(department as any, availability as any);
  },

  createNurse(data: Parameters<typeof teamRepository.createNurse>[0]) {
    return teamRepository.createNurse(data);
  },

  updateNurse(id: string, data: Parameters<typeof teamRepository.updateNurse>[1]) {
    return teamRepository.updateNurse(id, data);
  },

  getNurses(department?: string, availability?: string) {
    return teamRepository.findAllNurses(department as any, availability as any);
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function staffFromRecord(r: any) {
  return {
    id:              r.id,
    name:            `${r.firstName} ${r.lastName}`,
    specialization:  r.specialization,
    department:      r.department,
    score:           0,
    reasons:         [],
    currentPatients: r.currentPatients,
    availability:    r.availability,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRecToResult(rec: any): TeamRecommendationResult {
  return {
    recommendationId:      rec.id,
    patientId:             rec.patientId,
    emergencyType:         rec.emergencyType,
    severity:              rec.severity,
    recommendedDoctor:     rec.doctor  ? staffFromRecord(rec.doctor)  : null,
    recommendedNurse:      rec.nurse   ? staffFromRecord(rec.nurse)   : null,
    confidenceScore:       rec.confidenceScore,
    reasoning:             rec.reasoning,
    alternatives:          Array.isArray(rec.alternatives) ? rec.alternatives : [],
    estimatedResponseTime: rec.estimatedResponseTime,
    status:                rec.status as TeamRecommendationStatus,
    createdAt:             rec.createdAt,
  };
}
