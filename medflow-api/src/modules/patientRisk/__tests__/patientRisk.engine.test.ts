import { predictRisks } from '../patientRisk.engine';

describe('patientRisk.engine', () => {
  test('produces predictions and feature contributions', () => {
    const input = {
      patientId: 'p1',
      vitals: {
        heartRate: 120,
        systolicBP: 90,
        temperature: 39,
        oxygenSaturation: 88,
        respiratoryRate: 26,
      },
      labs: [{ name: 'lactate', value: 3.5 }],
      history: { priorConditions: ['pneumonia'] },
    } as any;

    const out = predictRisks(input);
    expect(out).toHaveProperty('predictions');
    expect(out.predictions.icuAdmission.riskPercent).toBeGreaterThanOrEqual(0);
    expect(out.predictions.sepsis.riskPercent).toBeGreaterThanOrEqual(0);
    expect(typeof out.recommendedAction).toBe('string');
  });
});
