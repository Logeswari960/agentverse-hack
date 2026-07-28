import fs from 'fs';
import path from 'path';
import {
  SeverityLevel,
} from '../types/team.types';

const defaultPolicy = {
  severityWeight: {
    CRITICAL: 1.0,
    HIGH: 0.75,
    MEDIUM: 0.5,
    LOW: 0.25,
  } as Record<SeverityLevel, number>,
  specializationRankBonus: { 0: 40, 1: 25, 2: 10 } as Record<number, number>,
  baseResponseTime: { CRITICAL: 2, HIGH: 5, MEDIUM: 10, LOW: 20 } as Record<SeverityLevel, number>,
  maxDoctorScore: 100,
  maxNurseScore: 80,
};

let loaded: typeof defaultPolicy = defaultPolicy;
const p = path.join(__dirname, 'teamPolicy.json');
function loadPolicy() {
  try {
    if (fs.existsSync(p)) {
      const raw = fs.readFileSync(p, 'utf8');
      const parsed = JSON.parse(raw);
      loaded = { ...defaultPolicy, ...parsed };
    } else {
      loaded = defaultPolicy;
    }
  } catch (e) {
    // ignore and use defaults
    console.error('Failed to load team policy, using defaults', e);
    loaded = defaultPolicy;
  }
}

loadPolicy();

// Allow runtime reload
export function reloadPolicy() { loadPolicy(); return loaded; }
export function getPolicy() { return loaded; }
export const TEAM_POLICY = loaded;

// Persist policy to disk and reload
export function savePolicy(newPolicy: Partial<typeof defaultPolicy>) {
  try {
    const merged = { ...loaded, ...newPolicy };
    fs.writeFileSync(p, JSON.stringify(merged, null, 2), 'utf8');
    loadPolicy();
    return loaded;
  } catch (e) {
    console.error('Failed to save team policy', e);
    throw e;
  }
}
