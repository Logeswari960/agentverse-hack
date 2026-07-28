import { triageRepository } from './triage.repository';
import { assess } from './triage.engine';
import {
  TriageRequestDTO, TriageConfirmDTO, TriageReviseDTO,
  TriageResult, TriageStatus, TriageCategory,
} from '../../types/triage.types';

export const triageService = {
  // ─── Assess ─────────────────────────────────────────────────────────────────

  async assess(req: TriageRequestDTO): Promise<TriageResult> {
    const output = assess(req);

    const record = await triageRepository.create({
      patientId:             req.patientId,
      symptoms:              req.symptoms,
      painLevel:             req.painLevel,
      age:                   req.age,
      arrivalMode:           req.arrivalMode,
      existingDiseases:      req.existingDiseases,
      medicalHistory:        req.medicalHistory,
      allergies:             req.allergies,
      heartRate:             req.vitalSigns.heartRate,
      bloodPressure:         req.vitalSigns.bloodPressure,
      oxygenSaturation:      req.vitalSigns.oxygenSaturation,
      temperature:           req.vitalSigns.temperature,
      respiratoryRate:       req.vitalSigns.respiratoryRate,
      gcsScore:              req.vitalSigns.gcsScore,
      emergencyLevel:        output.emergencyLevel,
      triageCategory:        output.triageCategory,
      riskScore:             output.riskScore,
      waitingTime:           output.waitingTime,
      recommendedDepartment: output.recommendedDepartment,
      confidenceScore:       output.confidenceScore,
      reasoning:             output.reasoning,
      alternativeAssessment: output.alternativeAssessment,
    });

    return mapToExtendedResult(record) as TriageResult;
  },

  // ─── Confirm ────────────────────────────────────────────────────────────────

  async confirm(dto: TriageConfirmDTO): Promise<TriageResult> {
    const existing = await triageRepository.findById(dto.assessmentId);
    if (!existing) throw new Error(`Assessment ${dto.assessmentId} not found`);
    if (existing.status === TriageStatus.CLOSED) {
      throw new Error('Cannot confirm a closed assessment');
    }
    const updated = await triageRepository.confirm(dto.assessmentId, dto.confirmedBy, dto.notes);
    return mapToResult(updated);
  },

  // ─── Revise ─────────────────────────────────────────────────────────────────

  async revise(dto: TriageReviseDTO): Promise<TriageResult> {
    const existing = await triageRepository.findById(dto.assessmentId);
    if (!existing) throw new Error(`Assessment ${dto.assessmentId} not found`);
    if (existing.status === TriageStatus.CLOSED) {
      throw new Error('Cannot revise a closed assessment');
    }
    const updated = await triageRepository.revise(dto.assessmentId, dto.revisedBy, {
      emergencyLevel:        dto.emergencyLevel,
      triageCategory:        dto.triageCategory,
      recommendedDepartment: dto.recommendedDepartment,
      notes:                 dto.notes,
    });
    return mapToResult(updated);
  },

  // ─── Queries ────────────────────────────────────────────────────────────────

  async getById(id: string): Promise<TriageResult | null> {
    const record = await triageRepository.findById(id);
    return record ? mapToResult(record) : null;
  },

  getByPatient(patientId: string) {
    return triageRepository.findByPatient(patientId);
  },

  getByCategory(category: TriageCategory) {
    return triageRepository.findByCategory(category);
  },

  getPending() {
    return triageRepository.findPending();
  },

  getQueue() {
    return triageRepository.findQueue();
  },

  getStats() {
    return triageRepository.getStats();
  },

  async close(id: string): Promise<void> {
    const existing = await triageRepository.findById(id);
    if (!existing) throw new Error(`Assessment ${id} not found`);
    await triageRepository.close(id);
  },
};

// ─── Mapper ───────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapToResult(record: any): TriageResult {
  return {
    assessmentId:          record.id,
    patientId:             record.patientId,
    emergencyLevel:        record.emergencyLevel,
    triageCategory:        record.triageCategory,
    riskScore:             record.riskScore,
    waitingTime:           record.waitingTime,
    recommendedDepartment: record.recommendedDepartment,
    confidenceScore:       record.confidenceScore,
    reasoning:             record.reasoning,
    alternativeAssessment: Array.isArray(record.alternativeAssessment)
      ? record.alternativeAssessment
      : [],
    status:    record.status,
    createdAt: record.createdAt,
  };
}

// Enhance result with demo-friendly fields
export function mapToExtendedResult(record: any) {
  const base = mapToResult(record) as any;
  const score = Number(base.riskScore ?? 0);
  let riskLevel = 'Low';
  if (score >= 80) riskLevel = 'Critical';
  else if (score >= 60) riskLevel = 'High';
  else if (score >= 40) riskLevel = 'Medium';
  else if (score >= 20) riskLevel = 'Low';

  const recommendedAction = (() => {
    switch (base.triageCategory) {
      case 'IMMEDIATE': return 'Immediate resuscitation and ICU admission';
      case 'EMERGENT':  return 'Urgent physician assessment; consider ICU/HD transfer';
      case 'URGENT':    return 'Expedite evaluation and diagnostics; possible admission';
      case 'LESS_URGENT': return 'Treat in ED; observe and discharge if stable';
      default: return 'Outpatient or routine care as appropriate';
    }
  })();

  return {
    ...base,
    priorityScore: score,
    riskLevel,
    category: base.recommendedDepartment,
    recommendedAction,
  };
}
