import { evaluateResources } from './resource.engine';

describe('resource engine', () => {
  it('scores high for critical patient with low SpO2', () => {
    const req: any = { patientId: 'p1', severity: 'CRITICAL', vitalSigns: { oxygenSat: 82, respiratoryRate: 36 } };
    const res = evaluateResources(req);
    expect(res.confidenceScore).toBeGreaterThan(0.6);
    expect(res.scoreBreakdown).toHaveProperty('icu');
    expect(res.scoreBreakdown).toHaveProperty('ventilator');
    expect(res.reasoning).toContain('ICU score');
  });

  it('marks pending for low severity', () => {
    const req: any = { patientId: 'p2', severity: 'LOW', vitalSigns: { oxygenSat: 98 } };
    const res = evaluateResources(req);
    expect(res.status).toBe('PENDING');
    expect(res.confidenceScore).toBeLessThanOrEqual(0.6);
  });
});
