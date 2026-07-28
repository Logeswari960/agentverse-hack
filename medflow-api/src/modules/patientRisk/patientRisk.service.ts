import { patientRiskRepository } from './patientRisk.repository';
import { predictRisks } from './patientRisk.engine';
import { PatientRiskInput } from '../../types/patientRisk.types';

export const patientRiskService = {
  async assess(input: PatientRiskInput) {
    const result = predictRisks(input);

    const rec = await patientRiskRepository.create({
      patientId: input.patientId,
      inputData: input,
      predictions: result.predictions,
      featureContribs: result.featureMap,
      recommendedAction: result.recommendedAction,
      confidenceScore: result.confidenceScore,
      notes: input.notes,
    });

    return {
      id: rec.id,
      patientId: rec.patientId,
      predictions: rec.predictions,
      recommendedAction: rec.recommendedAction,
      confidenceScore: rec.confidenceScore,
      reasoning: result.reasoning,
      createdAt: rec.createdAt,
    };
  },

  getAssessment(id: string) { return patientRiskRepository.findById(id); },
  getByPatient(patientId: string) { return patientRiskRepository.findByPatient(patientId); },
};
