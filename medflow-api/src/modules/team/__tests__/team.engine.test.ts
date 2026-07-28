import {
  scoreDoctor, scoreNurse,
  rankDoctors, rankNurses,
  buildAlternatives,
  computeTeamConfidence,
  estimateResponseTime,
  buildTeamReasoning,
  toStaffSummary,
} from '../team.engine';
import {
  DoctorRecord, NurseRecord,
  Specialization, Department, StaffAvailability, ShiftType,
  TeamRecommendationRequestDTO,
} from '../../../types/team.types';

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const shift = { shiftType: ShiftType.MORNING, shiftStart: new Date(), shiftEnd: new Date(Date.now() + 8 * 3600_000) };

const makeDoctor = (overrides: Partial<DoctorRecord> = {}): DoctorRecord => ({
  id:              'd-1',
  firstName:       'Alice',
  lastName:        'Smith',
  specialization:  Specialization.CARDIOLOGY,
  department:      Department.CARDIOLOGY,
  availability:    StaffAvailability.AVAILABLE,
  currentPatients: 1,
  maxPatients:     5,
  experienceYears: 12,
  isActive:        true,
  ...shift,
  ...overrides,
});

const makeNurse = (overrides: Partial<NurseRecord> = {}): NurseRecord => ({
  id:              'n-1',
  firstName:       'Bob',
  lastName:        'Jones',
  department:      Department.CARDIOLOGY,
  availability:    StaffAvailability.AVAILABLE,
  currentPatients: 2,
  maxPatients:     8,
  experienceYears: 6,
  certifications:  ['ACLS', 'CCU'],
  isActive:        true,
  ...shift,
  ...overrides,
});

const heartAttackReq: TeamRecommendationRequestDTO = {
  patientId:      'pat-1',
  emergencyType:  'HEART_ATTACK' as any,
  severity:       'CRITICAL',
  symptoms:       ['chest pain', 'shortness of breath'],
  vitalSigns:     { heartRate: 120, oxygenSat: 88, bloodPressure: '90/60' },
  medicalHistory: ['hypertension'],
  allergies:      [],
  age:            65,
};

const traumaReq: TeamRecommendationRequestDTO = {
  patientId:      'pat-2',
  emergencyType:  'TRAUMA' as any,
  severity:       'HIGH',
  symptoms:       ['bleeding', 'fracture'],
  vitalSigns:     { heartRate: 110 },
  medicalHistory: [],
  allergies:      [],
  age:            30,
};

const pediatricReq: TeamRecommendationRequestDTO = {
  patientId:      'pat-3',
  emergencyType:  'PEDIATRIC_EMERGENCY' as any,
  severity:       'HIGH',
  symptoms:       ['fever', 'seizure'],
  vitalSigns:     { heartRate: 160 },
  medicalHistory: [],
  allergies:      [],
  age:            5,
};

// ─── scoreDoctor ──────────────────────────────────────────────────────────────

describe('scoreDoctor', () => {
  it('gives highest score to primary specialization match', () => {
    const cardiologist = makeDoctor({ specialization: Specialization.CARDIOLOGY });
    const internist    = makeDoctor({ id: 'd-2', specialization: Specialization.INTERNAL_MEDICINE });
    const cScore = scoreDoctor(cardiologist, heartAttackReq).score;
    const iScore = scoreDoctor(internist,    heartAttackReq).score;
    expect(cScore).toBeGreaterThan(iScore);
  });

  it('penalises high workload', () => {
    const lowLoad  = makeDoctor({ currentPatients: 0, maxPatients: 5 });
    const highLoad = makeDoctor({ currentPatients: 4, maxPatients: 5 });
    expect(scoreDoctor(lowLoad, heartAttackReq).score).toBeGreaterThan(
      scoreDoctor(highLoad, heartAttackReq).score,
    );
  });

  it('adds pediatric bonus for minor patient', () => {
    const pediatrician = makeDoctor({ specialization: Specialization.PEDIATRICS, department: Department.PEDIATRICS });
    const result = scoreDoctor(pediatrician, pediatricReq);
    expect(result.reasons.some(r => r.includes('Pediatric'))).toBe(true);
  });

  it('adds respiratory bonus for low O₂ saturation', () => {
    const pulmonologist = makeDoctor({ specialization: Specialization.PULMONOLOGY });
    const lowO2Req = { ...heartAttackReq, vitalSigns: { oxygenSat: 85 } };
    const result = scoreDoctor(pulmonologist, lowO2Req as any);
    expect(result.reasons.some(r => r.includes('O₂'))).toBe(true);
  });

  it('adds GCS bonus for neurological specialist when GCS < 9', () => {
    const neurologist = makeDoctor({ specialization: Specialization.NEUROLOGY });
    const lowGCSReq = { ...heartAttackReq, vitalSigns: { gcsScore: 7 } };
    const result = scoreDoctor(neurologist, lowGCSReq as any);
    expect(result.reasons.some(r => r.includes('GCS'))).toBe(true);
  });

  it('applies severity weight — CRITICAL scores higher than LOW', () => {
    const doctor = makeDoctor();
    const critScore = scoreDoctor(doctor, { ...heartAttackReq, severity: 'CRITICAL' }).score;
    const lowScore  = scoreDoctor(doctor, { ...heartAttackReq, severity: 'LOW'      }).score;
    expect(critScore).toBeGreaterThan(lowScore);
  });

  it('score is never negative', () => {
    const overloaded = makeDoctor({ currentPatients: 5, maxPatients: 5, experienceYears: 0 });
    expect(scoreDoctor(overloaded, heartAttackReq).score).toBeGreaterThanOrEqual(0);
  });

  it('includes reasons array', () => {
    const result = scoreDoctor(makeDoctor(), heartAttackReq);
    expect(result.reasons.length).toBeGreaterThan(0);
  });
});

// ─── scoreNurse ───────────────────────────────────────────────────────────────

describe('scoreNurse', () => {
  it('gives higher score to nurse with relevant certifications', () => {
    const certified   = makeNurse({ certifications: ['ACLS', 'CCU', 'CCRN'] });
    const uncertified = makeNurse({ id: 'n-2', certifications: [] });
    expect(scoreNurse(certified, heartAttackReq).score).toBeGreaterThan(
      scoreNurse(uncertified, heartAttackReq).score,
    );
  });

  it('penalises high workload', () => {
    const lowLoad  = makeNurse({ currentPatients: 0, maxPatients: 8 });
    const highLoad = makeNurse({ currentPatients: 7, maxPatients: 8 });
    expect(scoreNurse(lowLoad, heartAttackReq).score).toBeGreaterThan(
      scoreNurse(highLoad, heartAttackReq).score,
    );
  });

  it('gives department match bonus', () => {
    const matched    = makeNurse({ department: Department.CARDIOLOGY });
    const unmatched  = makeNurse({ id: 'n-2', department: Department.GENERAL });
    expect(scoreNurse(matched, heartAttackReq).score).toBeGreaterThan(
      scoreNurse(unmatched, heartAttackReq).score,
    );
  });

  it('score is never negative', () => {
    const overloaded = makeNurse({ currentPatients: 8, maxPatients: 8, experienceYears: 0, certifications: [] });
    expect(scoreNurse(overloaded, heartAttackReq).score).toBeGreaterThanOrEqual(0);
  });

  it('applies severity weight', () => {
    const nurse = makeNurse();
    const critScore = scoreNurse(nurse, { ...heartAttackReq, severity: 'CRITICAL' }).score;
    const lowScore  = scoreNurse(nurse, { ...heartAttackReq, severity: 'LOW'      }).score;
    expect(critScore).toBeGreaterThan(lowScore);
  });
});

// ─── rankDoctors / rankNurses ─────────────────────────────────────────────────

describe('rankDoctors', () => {
  it('returns doctors sorted by descending score', () => {
    const doctors = [
      makeDoctor({ id: 'd-1', specialization: Specialization.INTERNAL_MEDICINE }),
      makeDoctor({ id: 'd-2', specialization: Specialization.CARDIOLOGY }),
      makeDoctor({ id: 'd-3', specialization: Specialization.EMERGENCY_MEDICINE }),
    ];
    const ranked = rankDoctors(doctors, heartAttackReq);
    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i - 1].score).toBeGreaterThanOrEqual(ranked[i].score);
    }
  });

  it('returns empty array for empty input', () => {
    expect(rankDoctors([], heartAttackReq)).toHaveLength(0);
  });

  it('trauma request ranks trauma surgeon first', () => {
    const doctors = [
      makeDoctor({ id: 'd-1', specialization: Specialization.CARDIOLOGY,     department: Department.CARDIOLOGY }),
      makeDoctor({ id: 'd-2', specialization: Specialization.TRAUMA_SURGERY, department: Department.SURGERY }),
    ];
    const ranked = rankDoctors(doctors, traumaReq);
    expect(ranked[0].doctor.specialization).toBe(Specialization.TRAUMA_SURGERY);
  });
});

describe('rankNurses', () => {
  it('returns nurses sorted by descending score', () => {
    const nurses = [
      makeNurse({ id: 'n-1', certifications: [],              department: Department.GENERAL }),
      makeNurse({ id: 'n-2', certifications: ['ACLS', 'CCU'], department: Department.CARDIOLOGY }),
    ];
    const ranked = rankNurses(nurses, heartAttackReq);
    expect(ranked[0].nurse.id).toBe('n-2');
  });
});

// ─── buildAlternatives ────────────────────────────────────────────────────────

describe('buildAlternatives', () => {
  it('excludes top doctor and nurse from alternatives', () => {
    const doctors = [
      { doctor: makeDoctor({ id: 'd-1' }), score: 90, reasons: [] },
      { doctor: makeDoctor({ id: 'd-2' }), score: 70, reasons: [] },
      { doctor: makeDoctor({ id: 'd-3' }), score: 50, reasons: [] },
    ];
    const nurses = [
      { nurse: makeNurse({ id: 'n-1' }), score: 80, reasons: [] },
      { nurse: makeNurse({ id: 'n-2' }), score: 60, reasons: [] },
    ];
    const alts = buildAlternatives(doctors, nurses, 'd-1', 'n-1');
    expect(alts.every(a => a.doctorId !== 'd-1')).toBe(true);
    expect(alts.every(a => a.nurseId  !== 'n-1')).toBe(true);
  });

  it('returns at most 3 alternatives', () => {
    const doctors = Array.from({ length: 5 }, (_, i) => ({
      doctor: makeDoctor({ id: `d-${i}` }), score: 80 - i * 10, reasons: [],
    }));
    const nurses = Array.from({ length: 5 }, (_, i) => ({
      nurse: makeNurse({ id: `n-${i}` }), score: 70 - i * 10, reasons: [],
    }));
    const alts = buildAlternatives(doctors, nurses, 'd-0', 'n-0');
    expect(alts.length).toBeLessThanOrEqual(3);
  });

  it('assigns sequential rank starting at 1', () => {
    const doctors = [
      { doctor: makeDoctor({ id: 'd-1' }), score: 90, reasons: [] },
      { doctor: makeDoctor({ id: 'd-2' }), score: 70, reasons: [] },
    ];
    const nurses = [{ nurse: makeNurse({ id: 'n-1' }), score: 80, reasons: [] }];
    const alts = buildAlternatives(doctors, nurses, 'd-1', 'n-1');
    expect(alts[0].rank).toBe(1);
  });
});

// ─── computeTeamConfidence ────────────────────────────────────────────────────

describe('computeTeamConfidence', () => {
  it('returns 0 when no doctor and no nurse', () => {
    expect(computeTeamConfidence(undefined, undefined, 'CRITICAL', 0, 0)).toBe(0);
  });

  it('returns value between 0 and 1', () => {
    const doctor = { doctor: makeDoctor(), score: 75, reasons: [] };
    const nurse  = { nurse:  makeNurse(),  score: 60, reasons: [] };
    const conf = computeTeamConfidence(doctor, nurse, 'HIGH', 3, 5);
    expect(conf).toBeGreaterThanOrEqual(0);
    expect(conf).toBeLessThanOrEqual(1);
  });

  it('higher scores produce higher confidence', () => {
    const highDoctor = { doctor: makeDoctor(), score: 95, reasons: [] };
    const lowDoctor  = { doctor: makeDoctor(), score: 20, reasons: [] };
    const nurse      = { nurse:  makeNurse(),  score: 60, reasons: [] };
    expect(
      computeTeamConfidence(highDoctor, nurse, 'HIGH', 3, 3),
    ).toBeGreaterThan(
      computeTeamConfidence(lowDoctor, nurse, 'HIGH', 3, 3),
    );
  });
});

// ─── estimateResponseTime ─────────────────────────────────────────────────────

describe('estimateResponseTime', () => {
  it('CRITICAL has lower base ERT than LOW', () => {
    expect(estimateResponseTime('CRITICAL')).toBeLessThan(estimateResponseTime('LOW'));
  });

  it('adds delay for high workload doctor', () => {
    const busyDoctor = { doctor: makeDoctor({ currentPatients: 4, maxPatients: 5 }), score: 80, reasons: [] };
    const freeDoctor = { doctor: makeDoctor({ currentPatients: 0, maxPatients: 5 }), score: 80, reasons: [] };
    expect(estimateResponseTime('HIGH', busyDoctor)).toBeGreaterThan(
      estimateResponseTime('HIGH', freeDoctor),
    );
  });

  it('adds penalty when no doctor available', () => {
    const withDoctor    = estimateResponseTime('HIGH', { doctor: makeDoctor(), score: 80, reasons: [] });
    const withoutDoctor = estimateResponseTime('HIGH', undefined);
    expect(withoutDoctor).toBeGreaterThan(withDoctor);
  });
});

// ─── buildTeamReasoning ───────────────────────────────────────────────────────

describe('buildTeamReasoning', () => {
  it('includes emergency type and severity', () => {
    const text = buildTeamReasoning(heartAttackReq);
    expect(text).toContain('HEART_ATTACK');
    expect(text).toContain('CRITICAL');
  });

  it('includes doctor name when provided', () => {
    const doctor = { doctor: makeDoctor(), score: 80, reasons: ['Cardiology match'] };
    const text = buildTeamReasoning(heartAttackReq, doctor);
    expect(text).toContain('Alice Smith');
  });

  it('includes nurse name when provided', () => {
    const nurse = { nurse: makeNurse(), score: 70, reasons: ['Department match'] };
    const text = buildTeamReasoning(heartAttackReq, undefined, nurse);
    expect(text).toContain('Bob Jones');
  });

  it('mentions escalation when no doctor available', () => {
    const text = buildTeamReasoning(heartAttackReq, undefined, undefined, 0.3, 10);
    expect(text).toContain('escalation');
  });

  it('says STRONG MATCH for high confidence', () => {
    const text = buildTeamReasoning(heartAttackReq, undefined, undefined, 0.9, 2);
    expect(text).toContain('STRONG MATCH');
  });

  it('says WEAK MATCH for low confidence', () => {
    const text = buildTeamReasoning(heartAttackReq, undefined, undefined, 0.2, 15);
    expect(text).toContain('WEAK MATCH');
  });

  it('includes vital signs when present', () => {
    const text = buildTeamReasoning(heartAttackReq);
    expect(text).toContain('HR 120');
    expect(text).toContain('SpO₂ 88%');
  });
});

// ─── toStaffSummary ───────────────────────────────────────────────────────────

describe('toStaffSummary', () => {
  it('maps doctor to StaffSummary correctly', () => {
    const scored = { doctor: makeDoctor(), score: 85, reasons: ['match'] };
    const summary = toStaffSummary(scored);
    expect(summary.id).toBe('d-1');
    expect(summary.name).toBe('Alice Smith');
    expect(summary.specialization).toBe(Specialization.CARDIOLOGY);
    expect(summary.score).toBe(85);
  });

  it('maps nurse to StaffSummary correctly', () => {
    const scored = { nurse: makeNurse(), score: 70, reasons: ['dept match'] };
    const summary = toStaffSummary(scored);
    expect(summary.id).toBe('n-1');
    expect(summary.name).toBe('Bob Jones');
    expect(summary.department).toBe(Department.CARDIOLOGY);
  });
});
