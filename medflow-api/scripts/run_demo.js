const fetch = globalThis.fetch || require('node-fetch');
const fs = require('fs');

async function post(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const txt = await res.text();
  let parsed = txt;
  try { parsed = JSON.parse(txt); } catch (e) {}
  return parsed;
}

(async ()=>{
  const base = 'http://localhost:4000';
  const triage = await post(base + '/api/agents/emergency-triage', {
    patientId: 'arun-1',
    symptoms: ['chest pain','shortness of breath','sweating'],
    painLevel: 8,
    age: 58,
    arrivalMode: 'AMBULANCE',
    existingDiseases: ['diabetes','hypertension'],
    medicalHistory: ['diabetes','hypertension'],
    allergies: [],
    vitalSigns: { heartRate:125, bloodPressure:'90/60', oxygenSaturation:88, temperature:38.2, respiratoryRate:26 },
    notes: 'Demo: acute chest pain'
  });
  console.log('\n--- TRIAGE ---\n', JSON.stringify(triage, null, 2));

  const risk = await post(base + '/api/agents/patient-risk-prediction', {
    patientId: 'arun-1',
    vitals: { heartRate:125, systolicBP:90, diastolicBP:60, temperature:38.2, oxygenSaturation:88, respiratoryRate:26 },
    history: { priorConditions: ['diabetes','hypertension'] },
    notes: 'Demo run'
  });
  console.log('\n--- RISK ---\n', JSON.stringify(risk, null, 2));

  const resources = await post(base + '/api/agents/hospital-resource-optimization', {
    patientId: 'arun-1', severity: 'CRITICAL', primaryDiagnosis: 'Acute coronary syndrome', requiresIsolation: false, requiresVentilator: false, requiresICU: true, requiresECG: true, requiresOxygen: true, age:58, notes: 'Demo resource request'
  });
  console.log('\n--- RESOURCES ---\n', JSON.stringify(resources, null, 2));

  const team = await post(base + '/api/agents/medical-team-coordination', {
    patientId: 'arun-1', emergencyType: 'HEART_ATTACK', severity: 'CRITICAL', symptoms: ['chest pain','shortness of breath','sweating'], vitalSigns: { heartRate:125, bloodPressure:'90/60', oxygenSat:88, temperature:38.2 }, medicalHistory: ['diabetes','hypertension'], allergies: [], age:58, notes: 'Demo team'
  });
  console.log('\n--- TEAM ---\n', JSON.stringify(team, null, 2));

  const comm = await post(base + '/api/agents/emergency-communication', {
    alertType: 'EMERGENCY', priority: 5, message: 'Incoming critical patient: Arun Kumar (58) – chest pain, low SpO2', channels: ['PUSH','SMS','EMAIL'], recipients: [{ id:'doc-1', name: 'Dr. Priya Shah', role: 'DOCTOR', contact: { email: 'priya@hospital.test' } }], notes: 'Auto-alert from pipeline'
  });
  console.log('\n--- COMM ---\n', JSON.stringify(comm, null, 2));

  const ops = await post(base + '/api/agents/hospital-operations-intelligence', {
    emergencyQueue:5, doctorWorkload:{ CARDIOLOGY:3, EMERGENCY:5 }, nurseWorkload:{ CARDIOLOGY:4, EMERGENCY:6 }, bedOccupancy:85, equipmentUsage:{ VENTILATOR:60, ECG_MONITOR:40 }, waitingTimeAvg:25, resourceUtil:{ ICU_BED:0.9, GENERAL_BED:0.7 }, departmentPerf:{ EMERGENCY:{ throughput:20, avgWait:30 }, CARDIOLOGY:{ throughput:8, avgWait:40 } }, notes:'Snapshot demo'
  });
  console.log('\n--- OPS ---\n', JSON.stringify(ops, null, 2));

})().catch(e=>{ console.error(e); process.exit(1); });
