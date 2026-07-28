import {
  DoctorRecord, NurseRecord,
  ScoredDoctor, ScoredNurse,
  AlternativeRecommendation, StaffSummary,
  TeamRecommendationRequestDTO, ScoreBreakdown,
  Specialization, Department, StaffAvailability,
  SeverityLevel,
  EmergencyType,
} from '../../types/team.types';
import { TEAM_POLICY } from '../../config/team.config';
import { EMERGENCY_SPECIALIZATION_MAP, EMERGENCY_DEPARTMENT_MAP } from '../../types/team.types';


// ─── Doctor Scoring ───────────────────────────────────────────────────────────

export function scoreDoctor(doctor: DoctorRecord, req: TeamRecommendationRequestDTO): ScoredDoctor {
  const breakdown: Record<string, number> = {};
  let score = 0;
  const reasons: string[] = [];
  const notSelected: string[] = [];
  const emergencyType = req.emergencyType as EmergencyType;
  const requiredSpecs = EMERGENCY_SPECIALIZATION_MAP[emergencyType] ?? [Specialization.EMERGENCY_MEDICINE];

  // Specialization match — rank-weighted bonus
  const specIndex = requiredSpecs.indexOf(doctor.specialization as Specialization);
  const specBonus = specIndex !== -1 ? ((TEAM_POLICY.specializationRankBonus as any)[specIndex] ?? 5) : 0;
  breakdown.specialization = specBonus;
  score += specBonus;
  if (specBonus > 0) reasons.push(`Specialization match (${doctor.specialization}) — rank ${specIndex + 1}`);
  else notSelected.push('Specialization mismatch');

  // Department match
  const requiredDepts = EMERGENCY_DEPARTMENT_MAP[emergencyType] ?? [Department.EMERGENCY];
  const deptIndex = requiredDepts.indexOf(doctor.department as Department);
  const deptScore = deptIndex !== -1 ? (15 - deptIndex * 4) : -10;
  breakdown.department = deptScore;
  score += deptScore;
  if (deptScore > 0) reasons.push(`Department match: ${doctor.department}`);
  else notSelected.push('Department mismatch');

  // Experience bonus (capped at 20 pts)
  const expBonus = Math.min(doctor.experienceYears * 1.5, 20);
  breakdown.experience = expBonus;
  score += expBonus;
  if (expBonus > 0) reasons.push(`Experience: ${doctor.experienceYears} yrs`);

  // Workload penalty — penalise when near capacity
  const workloadRatio = doctor.maxPatients > 0 ? doctor.currentPatients / doctor.maxPatients : 1;
  const workloadPenalty = Math.round(workloadRatio * ((TEAM_POLICY as any).workloadPenaltyFactor ?? 30));
  breakdown.workloadPenalty = -workloadPenalty;
  score -= workloadPenalty;
  if (workloadRatio > 0.9) notSelected.push(`Overloaded (${doctor.currentPatients}/${doctor.maxPatients})`);
  if (workloadRatio > 0.8) reasons.push(`High workload: ${doctor.currentPatients}/${doctor.maxPatients}`);

  // Shift availability / fatigue
  const now = new Date();
  let shiftAvailable = true;
  try {
    const start = new Date(doctor.shiftStart);
    const end = new Date(doctor.shiftEnd);
    shiftAvailable = now >= start && now <= end;
  } catch (e) { shiftAvailable = true; }
  const shiftScore = shiftAvailable ? 5 : -20;
  breakdown.shift = shiftScore;
  score += shiftScore;
  if (!shiftAvailable) notSelected.push('Off-shift');

  // Fatigue score — derived from patients and shift length
  const shiftDurationHrs = (() => {
    try { return (new Date(doctor.shiftEnd).getTime() - new Date(doctor.shiftStart).getTime()) / 3600_000; } catch (e) { return 8; }
  })();
  const fatigue = Math.min(1, Math.max(0, (doctor.currentPatients / Math.max(1, doctor.maxPatients)) + (8 / Math.max(1, shiftDurationHrs)) * 0.2));
  const fatiguePenalty = Math.round(fatigue * ((TEAM_POLICY as any).fatiguePenaltyFactor ?? 20));
  breakdown.fatigue = -fatiguePenalty;
  score -= fatiguePenalty;
  if (fatigue > 0.85) notSelected.push('High fatigue');

  // Certification / skill priority — small bonus
  const certBonus = 0; // left for specialization-specific certs
  breakdown.certification = certBonus;
  score += certBonus;

  // Domain-specific heuristics: pediatric, respiratory and neuro bonuses
  if (req.age !== undefined && req.age < 16 && doctor.specialization === Specialization.PEDIATRICS) {
    const pedBonus = 12;
    breakdown.pediatricBonus = pedBonus;
    score += pedBonus;
    reasons.push('Pediatric expertise (age < 16)');
  }

  if (req.vitalSigns?.oxygenSat !== undefined && req.vitalSigns.oxygenSat < 90 && doctor.specialization === Specialization.PULMONOLOGY) {
    const oxyBonus = 10;
    breakdown.respiratoryBonus = oxyBonus;
    score += oxyBonus;
    reasons.push(`Low O₂ match (SpO₂ ${req.vitalSigns.oxygenSat})`);
  }

  if (req.vitalSigns?.gcsScore !== undefined && req.vitalSigns.gcsScore < 9 && doctor.specialization === Specialization.NEUROLOGY) {
    const gcsBonus = 10;
    breakdown.gcsBonus = gcsBonus;
    score += gcsBonus;
    reasons.push(`GCS critical (${req.vitalSigns.gcsScore}) — neurology match`);
  }

  // Severity multiplier from policy
  const sevMul = (TEAM_POLICY.severityWeight as any)[req.severity] ?? 1.0;
  breakdown.severityMultiplier = sevMul;
  score = Math.round(score * sevMul);

  // Reasoning summary
  if (reasons.length === 0) reasons.push('General availability match');

  const finalScore = Math.max(Math.round(score * 100) / 100, 0);
  return { doctor, score: finalScore, reasons, breakdown, notSelectedReasons: notSelected };
}

// ─── Nurse Scoring ────────────────────────────────────────────────────────────

export function scoreNurse(nurse: NurseRecord, req: TeamRecommendationRequestDTO): ScoredNurse {
  const breakdown: Record<string, number> = {};
  let score = 0;
  const reasons: string[] = [];
  const notSelected: string[] = [];
  const emergencyType = req.emergencyType as EmergencyType;
  const requiredDepts = EMERGENCY_DEPARTMENT_MAP[emergencyType] ?? [Department.EMERGENCY];

  // Department match
  const deptIndex = requiredDepts.indexOf(nurse.department as Department);
  const deptScore = deptIndex !== -1 ? (20 - deptIndex * 4) : -8;
  breakdown.department = deptScore;
  score += deptScore;
  if (deptScore > 0) reasons.push(`Department match: ${nurse.department}`);
  else notSelected.push('Department mismatch');

  // Experience bonus (capped at 15 pts)
  const exp = Math.min(nurse.experienceYears * 1.2, 15);
  breakdown.experience = exp;
  score += exp;
  if (exp > 0) reasons.push(`Experience: ${nurse.experienceYears} yrs`);

  // Certification bonuses
  const certMap: Record<string, string[]> = {
    HEART_ATTACK:        ['ACLS', 'CCU', 'CCRN'],
    CARDIAC_ARREST:      ['ACLS', 'BLS', 'CCRN'],
    STROKE:              ['ACLS', 'CCRN', 'SCRN'],
    TRAUMA:              ['TNCC', 'CEN', 'TCRN'],
    BURN:                ['CBRN', 'WOCN', 'CEN'],
    RESPIRATORY_FAILURE: ['ACLS', 'CCRN', 'RRT'],
    SEPSIS:              ['CCRN', 'ACLS', 'CEN'],
    PEDIATRIC_EMERGENCY: ['PALS', 'CPN', 'CPEN'],
    OBSTETRIC_EMERGENCY: ['RNC-OB', 'C-EFM', 'NRP'],
    POISONING:           ['CEN', 'ACLS', 'CCRN'],
  };
  const relevantCerts = certMap[emergencyType] ?? ['CEN', 'ACLS'];
  const matchedCerts  = nurse.certifications.filter(c => relevantCerts.includes(c));
  const certScore = matchedCerts.length * 8;
  breakdown.certifications = certScore;
  score += certScore;
  if (matchedCerts.length > 0) reasons.push(`Relevant certifications: ${matchedCerts.join(', ')}`);
  else notSelected.push('Missing certifications');

  // Workload penalty
  const workloadRatio   = nurse.maxPatients > 0 ? nurse.currentPatients / nurse.maxPatients : 1;
  const workloadPenalty = Math.round(workloadRatio * ((TEAM_POLICY as any).nurseWorkloadPenaltyFactor ?? 25));
  breakdown.workloadPenalty = -workloadPenalty;
  score -= workloadPenalty;
  if (workloadRatio > 0.9) notSelected.push(`Overloaded (${nurse.currentPatients}/${nurse.maxPatients})`);
  if (workloadRatio > 0.8) reasons.push(`High workload: ${nurse.currentPatients}/${nurse.maxPatients}`);

  // Shift availability/fatigue
  let shiftAvailable = true;
  try {
    const start = new Date(nurse.shiftStart);
    const end = new Date(nurse.shiftEnd);
    shiftAvailable = new Date() >= start && new Date() <= end;
  } catch (e) { shiftAvailable = true; }
  const shiftScore = shiftAvailable ? 4 : -15;
  breakdown.shift = shiftScore;
  score += shiftScore;
  if (!shiftAvailable) notSelected.push('Off-shift');

  // Severity multiplier
  const sevMul = (TEAM_POLICY.severityWeight as any)[req.severity] ?? 1.0;
  breakdown.severityMultiplier = sevMul;
  score = Math.round(score * sevMul);

  if (reasons.length === 0) reasons.push('General availability match');

  return { nurse, score: Math.max(Math.round(score * 100) / 100, 0), reasons, breakdown, notSelectedReasons: notSelected };
}

// ─── Rank doctors and nurses ──────────────────────────────────────────────────

export function rankDoctors(doctors: DoctorRecord[], req: TeamRecommendationRequestDTO): ScoredDoctor[] {
  return doctors
    .map(d => scoreDoctor(d, req))
    .sort((a, b) => b.score - a.score);
}

export function rankNurses(nurses: NurseRecord[], req: TeamRecommendationRequestDTO): ScoredNurse[] {
  return nurses
    .map(n => scoreNurse(n, req))
    .sort((a, b) => b.score - a.score);
}

// ─── Build alternatives ───────────────────────────────────────────────────────

export function buildAlternatives(
  rankedDoctors: ScoredDoctor[],
  rankedNurses:  ScoredNurse[],
  topDoctorId?:  string,
  topNurseId?:   string,
): AlternativeRecommendation[] {
  const altDoctors = rankedDoctors.filter(d => d.doctor.id !== topDoctorId).slice(0, 3);
  const altNurses  = rankedNurses.filter(n => n.nurse.id !== topNurseId).slice(0, 3);
  const count      = Math.max(altDoctors.length, altNurses.length);
  const alts: AlternativeRecommendation[] = [];

  for (let i = 0; i < count; i++) {
    const d = altDoctors[i];
    const n = altNurses[i];
    alts.push({
      rank:          i + 1,
      doctorId:      d?.doctor.id,
      doctorName:    d ? `${d.doctor.firstName} ${d.doctor.lastName}` : undefined,
      doctorScore:   d?.score,
      nurseId:       n?.nurse.id,
      nurseName:     n ? `${n.nurse.firstName} ${n.nurse.lastName}` : undefined,
      nurseScore:    n?.score,
      combinedScore: Math.round(((d?.score ?? 0) + (n?.score ?? 0)) * 50) / 100,
      reasons:       [...(d?.reasons.slice(0, 2) ?? []), ...(n?.reasons.slice(0, 2) ?? [])],
    });
  }
  return alts;
}

// ─── Simulation of top combinations (doctor + nurse) ─────────────────────────
export function simulateRecommendations(
  rankedDoctors: ScoredDoctor[],
  rankedNurses: ScoredNurse[],
  topN: number = 3,
): {
  doctorId?: string;
  nurseId?: string;
  combinedScore: number;
  breakdown?: ScoreBreakdown;
}[] {
  const combos: { doctor?: ScoredDoctor; nurse?: ScoredNurse; combined: number; breakdown?: ScoreBreakdown }[] = [];
  const dList = rankedDoctors.slice(0, Math.max(5, topN * 2));
  const nList = rankedNurses.slice(0, Math.max(5, topN * 2));
  for (const d of dList) {
    for (const n of nList) {
      const combined = Math.round(((d.score ?? 0) + (n.score ?? 0)) * 100) / 2 / 100; // scaled
      combos.push({ doctor: d, nurse: n, combined, breakdown: { doctorScore: d.breakdown, nurseScore: n.breakdown, combinedScore: combined } });
    }
  }
  combos.sort((a, b) => b.combined - a.combined);
  return combos.slice(0, topN).map(c => ({ doctorId: c.doctor?.doctor.id, nurseId: c.nurse?.nurse.id, combinedScore: c.combined, breakdown: c.breakdown }));
}

// ─── Confidence score ─────────────────────────────────────────────────────────

export function computeTeamConfidence(
  topDoctor:     ScoredDoctor | undefined,
  topNurse:      ScoredNurse  | undefined,
  severity:      SeverityLevel,
  totalDoctors:  number,
  totalNurses:   number,
): number {
  if (!topDoctor && !topNurse) return 0;

  const maxDoctorScore = TEAM_POLICY.maxDoctorScore ?? 100;
  const maxNurseScore  = TEAM_POLICY.maxNurseScore ?? 80;

  const doctorRatio = topDoctor ? Math.min(topDoctor.score / maxDoctorScore, 1) : 0;
  const nurseRatio  = topNurse  ? Math.min(topNurse.score  / maxNurseScore,  1) : 0;

  const availabilityBonus = Math.min((totalDoctors + totalNurses) * 0.02, 0.1);
  const severityPenalty   = severity === 'CRITICAL' ? 0.05 : 0;

  const raw = (doctorRatio * 0.6 + nurseRatio * 0.4) + availabilityBonus - severityPenalty;
  return Math.min(Math.max(Math.round(raw * 100) / 100, 0), 1);
}

// ─── Estimated Response Time ──────────────────────────────────────────────────

export function estimateResponseTime(
  severity:    SeverityLevel,
  topDoctor?:  ScoredDoctor,
  topNurse?:   ScoredNurse,
): number {
  let ert = (TEAM_POLICY.baseResponseTime as any)[severity] ?? 10;

  // Workload adds delay
  if (topDoctor) {
    const ratio = topDoctor.doctor.currentPatients / topDoctor.doctor.maxPatients;
    ert += Math.round(ratio * 3);
  }
  if (topNurse) {
    const ratio = topNurse.nurse.currentPatients / topNurse.nurse.maxPatients;
    ert += Math.round(ratio * 2);
  }

  // No staff available — escalate ERT
  if (!topDoctor) ert += 5;
  if (!topNurse)  ert += 3;

  return ert;
}

// ─── Reasoning narrative ──────────────────────────────────────────────────────

export function buildTeamReasoning(
  req:        TeamRecommendationRequestDTO,
  topDoctor?: ScoredDoctor,
  topNurse?:  ScoredNurse,
  confidence: number = 0,
  ert:        number = 0,
): string {
  const lines: string[] = [
    `Emergency: ${req.emergencyType} | Severity: ${req.severity} | Patient age: ${req.age}.`,
  ];

  if (req.symptoms.length > 0)
    lines.push(`Symptoms: ${req.symptoms.join(', ')}.`);

  const vitals = req.vitalSigns;
  const vitalParts: string[] = [];
  if (vitals.heartRate)       vitalParts.push(`HR ${vitals.heartRate} bpm`);
  if (vitals.oxygenSat)       vitalParts.push(`SpO₂ ${vitals.oxygenSat}%`);
  if (vitals.bloodPressure)   vitalParts.push(`BP ${vitals.bloodPressure}`);
  if (vitals.gcsScore !== undefined) vitalParts.push(`GCS ${vitals.gcsScore}`);
  if (vitalParts.length > 0)  lines.push(`Vitals: ${vitalParts.join(', ')}.`);

  if (topDoctor) {
    lines.push(
      `Recommended doctor: Dr. ${topDoctor.doctor.firstName} ${topDoctor.doctor.lastName} ` +
      `(${topDoctor.doctor.specialization}, score: ${topDoctor.score}). ` +
      `Reasons: ${topDoctor.reasons.join('; ')}.`,
    );
  } else {
    lines.push('No available doctor matched the required specialization — escalation required.');
  }

  if (topNurse) {
    lines.push(
      `Recommended nurse: ${topNurse.nurse.firstName} ${topNurse.nurse.lastName} ` +
      `(${topNurse.nurse.department}, score: ${topNurse.score}). ` +
      `Reasons: ${topNurse.reasons.join('; ')}.`,
    );
  } else {
    lines.push('No available nurse matched the required department — escalation required.');
  }

  lines.push(`Confidence: ${(confidence * 100).toFixed(0)}%. Estimated response time: ${ert} min.`);

  if (confidence >= 0.8)      lines.push('Assessment: STRONG MATCH — proceed with recommendation.');
  else if (confidence >= 0.5) lines.push('Assessment: PARTIAL MATCH — review alternatives before proceeding.');
  else                        lines.push('Assessment: WEAK MATCH — manual escalation strongly advised.');

  return lines.join(' ');
}

// ─── Staff summary helper ─────────────────────────────────────────────────────

export function toStaffSummary(scored: ScoredDoctor): StaffSummary;
export function toStaffSummary(scored: ScoredNurse): StaffSummary;
export function toStaffSummary(scored: ScoredDoctor | ScoredNurse): StaffSummary {
  if ('doctor' in scored) {
    const d = scored.doctor;
    return {
      id:              d.id,
      name:            `${d.firstName} ${d.lastName}`,
      specialization:  d.specialization as Specialization,
      department:      d.department as Department,
      score:           scored.score,
      reasons:         scored.reasons,
      currentPatients: d.currentPatients,
      availability:    d.availability as StaffAvailability,
    };
  }
  const n = scored.nurse;
  return {
    id:              n.id,
    name:            `${n.firstName} ${n.lastName}`,
    department:      n.department as Department,
    score:           scored.score,
    reasons:         scored.reasons,
    currentPatients: n.currentPatients,
    availability:    n.availability as StaffAvailability,
  };
}

// ─── Re-export for convenience ────────────────────────────────────────────────

export { EmergencyType };
