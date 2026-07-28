import {
  scoreResource,
  detectConflicts,
  computeConfidence,
  buildReasoning,
  rankResources,
} from '../agent.engine';
import { PatientContext, deriveRequiredTypes } from '../../../types/agent.types';

// ─── Local enum mirrors (no prisma generate required) ─────────────────────────

const ResourceStatus = {
  AVAILABLE:   'AVAILABLE',
  RESERVED:    'RESERVED',
  ALLOCATED:   'ALLOCATED',
  MAINTENANCE: 'MAINTENANCE',
  OFFLINE:     'OFFLINE',
} as const;

const ResourceType = {
  ICU_BED:           'ICU_BED',
  EMERGENCY_BED:     'EMERGENCY_BED',
  GENERAL_BED:       'GENERAL_BED',
  ISOLATION_BED:     'ISOLATION_BED',
  VENTILATOR:        'VENTILATOR',
  OXYGEN_UNIT:       'OXYGEN_UNIT',
  ECG_MONITOR:       'ECG_MONITOR',
  DEFIBRILLATOR:     'DEFIBRILLATOR',
  WHEELCHAIR:        'WHEELCHAIR',
  MEDICAL_EQUIPMENT: 'MEDICAL_EQUIPMENT',
} as const;

type RS = typeof ResourceStatus[keyof typeof ResourceStatus];
type RT = typeof ResourceType[keyof typeof ResourceType];

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const makeResource = (overrides: Partial<{ id: string; name: string; type: RT; status: RS }> = {}) => ({
  id:        'res-1',
  name:      'ICU Bed A1',
  type:      ResourceType.ICU_BED as RT,
  status:    ResourceStatus.AVAILABLE as RS,
  location:  'Ward 3',
  notes:     null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const criticalCtx: PatientContext = {
  patientId:          'pat-1',
  severity:           'CRITICAL',
  primaryDiagnosis:   'Cardiac arrest',
  requiresIsolation:  false,
  requiresVentilator: true,
  requiresICU:        true,
  requiresECG:        true,
  requiresOxygen:     true,
  age:                70,
};

const lowCtx: PatientContext = {
  patientId:          'pat-2',
  severity:           'LOW',
  primaryDiagnosis:   'Minor fracture',
  requiresIsolation:  false,
  requiresVentilator: false,
  requiresICU:        false,
  requiresECG:        false,
  requiresOxygen:     false,
  age:                30,
};

// ─── scoreResource ────────────────────────────────────────────────────────────

describe('scoreResource', () => {
  it('gives higher score to ICU bed for critical ICU patient', () => {
    const icuBed   = makeResource({ type: ResourceType.ICU_BED });
    const genBed   = makeResource({ id: 'res-2', name: 'General Bed B1', type: ResourceType.GENERAL_BED });
    const required = deriveRequiredTypes(criticalCtx);

    const icuScore = scoreResource(icuBed as any, criticalCtx, required);
    const genScore = scoreResource(genBed as any, criticalCtx, required);

    expect(icuScore).toBeGreaterThan(genScore);
  });

  it('applies severity weight — critical scores higher than low for same resource', () => {
    const bed      = makeResource({ type: ResourceType.GENERAL_BED });
    const required = [ResourceType.GENERAL_BED as RT];

    const critScore = scoreResource(bed as any, criticalCtx, required as any);
    const lowScore  = scoreResource(bed as any, lowCtx, required as any);

    expect(critScore).toBeGreaterThan(lowScore);
  });

  it('adds elderly bonus for patients aged 65+', () => {
    const bed      = makeResource({ type: ResourceType.GENERAL_BED });
    const required = [ResourceType.GENERAL_BED as RT];
    const elderly  = { ...lowCtx, age: 70 };
    const young    = { ...lowCtx, age: 30 };

    expect(scoreResource(bed as any, elderly, required as any)).toBeGreaterThan(
      scoreResource(bed as any, young, required as any),
    );
  });
});

// ─── detectConflicts ──────────────────────────────────────────────────────────

describe('detectConflicts', () => {
  it('returns empty array when all resources are available', () => {
    const resources = [makeResource(), makeResource({ id: 'res-2' })];
    expect(detectConflicts(resources as any)).toHaveLength(0);
  });

  it('detects ALREADY_ALLOCATED conflict', () => {
    const resources = [makeResource({ status: ResourceStatus.ALLOCATED })];
    const conflicts = detectConflicts(resources as any);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].conflictType).toBe('ALREADY_ALLOCATED');
  });

  it('detects RESERVED conflict', () => {
    const resources = [makeResource({ status: ResourceStatus.RESERVED })];
    expect(detectConflicts(resources as any)[0].conflictType).toBe('RESERVED');
  });

  it('detects MAINTENANCE conflict', () => {
    const resources = [makeResource({ status: ResourceStatus.MAINTENANCE })];
    expect(detectConflicts(resources as any)[0].conflictType).toBe('MAINTENANCE');
  });
});

// ─── computeConfidence ────────────────────────────────────────────────────────

describe('computeConfidence', () => {
  it('returns 1.0 when no required types', () => {
    expect(computeConfidence([], [], [], 'LOW')).toBe(1);
  });

  it('returns high confidence when all types covered and no conflicts', () => {
    const required  = [ResourceType.ICU_BED, ResourceType.VENTILATOR] as any[];
    const available = [
      makeResource({ type: ResourceType.ICU_BED }),
      makeResource({ id: 'res-2', type: ResourceType.VENTILATOR }),
    ];
    const score = computeConfidence(required, available as any, [], 'CRITICAL');
    expect(score).toBeGreaterThanOrEqual(0.8);
  });

  it('penalises confidence for each conflict', () => {
    const required  = [ResourceType.ICU_BED] as any[];
    const available = [makeResource({ type: ResourceType.ICU_BED })];
    const conflicts = [
      { resourceId: 'x', resourceName: 'X', type: ResourceType.VENTILATOR, conflictType: 'RESERVED' as const },
      { resourceId: 'y', resourceName: 'Y', type: ResourceType.VENTILATOR, conflictType: 'RESERVED' as const },
    ];
    const withConflicts    = computeConfidence(required, available as any, conflicts, 'HIGH');
    const withoutConflicts = computeConfidence(required, available as any, [], 'HIGH');
    expect(withConflicts).toBeLessThan(withoutConflicts);
  });

  it('clamps confidence between 0 and 1', () => {
    const score = computeConfidence([], [], [], 'CRITICAL');
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });
});

// ─── rankResources ────────────────────────────────────────────────────────────

describe('rankResources', () => {
  it('ranks resources in descending score order', () => {
    const resources = [
      makeResource({ id: 'r1', type: ResourceType.GENERAL_BED }),
      makeResource({ id: 'r2', type: ResourceType.ICU_BED }),
      makeResource({ id: 'r3', type: ResourceType.VENTILATOR }),
    ];
    const required = deriveRequiredTypes(criticalCtx);
    const ranked   = rankResources(resources as any, criticalCtx, required);

    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i - 1].score).toBeGreaterThanOrEqual(ranked[i].score);
    }
  });

  it('assigns sequential rank starting at 1', () => {
    const resources = [makeResource(), makeResource({ id: 'r2', type: ResourceType.VENTILATOR })];
    const ranked    = rankResources(resources as any, criticalCtx, [ResourceType.ICU_BED, ResourceType.VENTILATOR] as any);
    expect(ranked[0].rank).toBe(1);
    expect(ranked[1].rank).toBe(2);
  });

  it('returns empty array for empty input', () => {
    expect(rankResources([], criticalCtx, [])).toHaveLength(0);
  });
});

// ─── buildReasoning ───────────────────────────────────────────────────────────

describe('buildReasoning', () => {
  it('includes patient id and diagnosis', () => {
    const reasoning = buildReasoning(criticalCtx, [], [], [], 0.9);
    expect(reasoning).toContain(criticalCtx.patientId);
    expect(reasoning).toContain(criticalCtx.primaryDiagnosis);
  });

  it('mentions conflicts when present', () => {
    const conflicts = [
      { resourceId: 'x', resourceName: 'Vent-1', type: ResourceType.VENTILATOR as any, conflictType: 'RESERVED' as const },
    ];
    const reasoning = buildReasoning(criticalCtx, [], [], conflicts, 0.5);
    expect(reasoning).toContain('conflict');
  });

  it('recommends APPROVE for high confidence', () => {
    expect(buildReasoning(criticalCtx, [], [], [], 0.9)).toContain('APPROVE');
  });

  it('recommends ESCALATE for low confidence', () => {
    expect(buildReasoning(criticalCtx, [ResourceType.ICU_BED as any], [], [], 0.2)).toContain('ESCALATE');
  });
});

// ─── deriveRequiredTypes ──────────────────────────────────────────────────────

describe('deriveRequiredTypes', () => {
  it('includes ICU_BED when requiresICU is true', () => {
    expect(deriveRequiredTypes(criticalCtx)).toContain(ResourceType.ICU_BED);
  });

  it('includes VENTILATOR when requiresVentilator is true', () => {
    expect(deriveRequiredTypes(criticalCtx)).toContain(ResourceType.VENTILATOR);
  });

  it('includes DEFIBRILLATOR for CRITICAL severity', () => {
    expect(deriveRequiredTypes(criticalCtx)).toContain(ResourceType.DEFIBRILLATOR);
  });

  it('uses GENERAL_BED for LOW severity non-ICU patient', () => {
    expect(deriveRequiredTypes(lowCtx)).toContain(ResourceType.GENERAL_BED);
  });

  it('returns no duplicates', () => {
    const types = deriveRequiredTypes(criticalCtx);
    expect(types.length).toBe(new Set(types).size);
  });
});
