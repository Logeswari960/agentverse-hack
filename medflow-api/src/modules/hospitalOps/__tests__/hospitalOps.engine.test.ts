import { computeKPIs, predictMetrics, generateSuggestions } from '../hospitalOps.engine';

describe('hospitalOps.engine', () => {
  test('computes KPIs and generates suggestions', () => {
    const snapshot = {
      emergencyQueue: 30,
      doctorWorkload: { d1: 5, d2: 7, d3: 6 },
      nurseWorkload: { n1: 4, n2: 5 },
      bedOccupancy: 92,
      equipmentUsage: { vent1: 90, monitor1: 80 },
      waitingTimeAvg: 75,
      resourceUtil: { x: 50 },
      departmentPerf: { ER: { throughput: 10, avgWait: 60 } },
    } as any;

    const kpis = computeKPIs(snapshot);
    expect(kpis.bedOccupancy).toBeGreaterThanOrEqual(0);
    const preds = predictMetrics(snapshot);
    expect(preds.length).toBeGreaterThan(0);
    const suggestions = generateSuggestions(kpis, snapshot);
    expect(Array.isArray(suggestions)).toBe(true);
  });
});
