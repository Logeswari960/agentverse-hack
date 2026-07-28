import { PrismaClient } from '@prisma/client';

// If DATABASE_URL is not provided (demo/local), provide a lightweight
// in-memory fallback for the triageAssessment model so the app can run
// without a live Postgres instance. This keeps changes minimal and focused
// on enabling local demos.
const globalForPrisma = globalThis as unknown as { prisma?: any };

export let prisma: any;

if (process.env.DATABASE_URL) {
  prisma = globalForPrisma.prisma ?? new PrismaClient({ log: ['error'] });
  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
} else {
  // Simple in-memory store for triage assessments
  type RecordAny = { id: string; createdAt: Date; updatedAt: Date; status?: string; triageCategory?: string } & any;
  const inMemory: { triageAssessments: RecordAny[] } = { triageAssessments: [] };
  // Additional stores
  (inMemory as any).patientRiskAssessments = [] as RecordAny[];
  (inMemory as any).hospitalResources = [] as RecordAny[];
  (inMemory as any).resourceAllocations = [] as RecordAny[];
  (inMemory as any).doctors = [] as RecordAny[];
  (inMemory as any).nurses = [] as RecordAny[];
  (inMemory as any).medicalTeamRecommendations = [] as RecordAny[];
  (inMemory as any).agentRecommendations = [] as RecordAny[];
  (inMemory as any).communicationAlerts = [] as RecordAny[];
  (inMemory as any).deliveryRecords = [] as RecordAny[];
  (inMemory as any).operationSnapshots = [] as RecordAny[];
  (inMemory as any).opsInsights = [] as RecordAny[];

  // add patient risk assessments store
  (inMemory as any).patientRiskAssessments = [] as RecordAny[];

  function makeId() { return `mem-${Date.now()}-${Math.floor(Math.random() * 10000)}`; }

  // Seed some sample staff and resources for demo
  (inMemory as any).doctors.push({ id: 'doc-1', firstName: 'Priya', lastName: 'Shah', email: 'priya@hospital.test', specialization: 'CARDIOLOGY', department: 'CARDIOLOGY', availability: 'AVAILABLE', shiftType: 'MORNING', shiftStart: new Date(), shiftEnd: new Date(Date.now() + 8*3600_000), currentPatients: 0, maxPatients: 5, isActive: true, createdAt: new Date(), updatedAt: new Date() });
  (inMemory as any).doctors.push({ id: 'doc-2', firstName: 'Mark', lastName: 'Li', email: 'mark@hospital.test', specialization: 'EMERGENCY_MEDICINE', department: 'EMERGENCY', availability: 'AVAILABLE', shiftType: 'MORNING', shiftStart: new Date(), shiftEnd: new Date(Date.now() + 8*3600_000), currentPatients: 1, maxPatients: 5, isActive: true, createdAt: new Date(), updatedAt: new Date() });
  (inMemory as any).nurses.push({ id: 'nurse-1', firstName: 'Asha', lastName: 'Patel', email: 'asha@hospital.test', department: 'CARDIOLOGY', availability: 'AVAILABLE', shiftType: 'MORNING', shiftStart: new Date(), shiftEnd: new Date(Date.now() + 8*3600_000), currentPatients: 0, maxPatients: 8, isActive: true, createdAt: new Date(), updatedAt: new Date() });
  (inMemory as any).hospitalResources.push({ id: 'icu-1', name: 'ICU Bed 1', type: 'ICU_BED', status: 'AVAILABLE', location: 'ICU Ward', notes: null, createdAt: new Date(), updatedAt: new Date() });
  (inMemory as any).hospitalResources.push({ id: 'vent-1', name: 'Ventilator 1', type: 'VENTILATOR', status: 'AVAILABLE', location: 'ICU Ward', notes: null, createdAt: new Date(), updatedAt: new Date() });

  const triageAssessment = {
    async create(opts: any) {
      const data = opts.data || opts;
      const rec: RecordAny = {
        id: makeId(),
        createdAt: new Date(),
        updatedAt: new Date(),
        status: data.status ?? 'PENDING',
        ...data,
      };
      inMemory.triageAssessments.push(rec);
      // include.patient compatibility
      if (opts.include && opts.include.patient) rec.patient = null;
      return rec;
    },

    async findUnique(opts: any) {
      const where = opts.where || {};
      return inMemory.triageAssessments.find(r => r.id === where.id) ?? null;
    },

    async findMany(opts: any = {}) {
      // Basic filtering for where.status, patientId, triageCategory
      let rows = [...inMemory.triageAssessments];
      if (opts.where) {
        const w = opts.where;
        if (w.status && w.status.in) rows = rows.filter(r => (w.status.in as string[]).includes(r.status));
        if (w.status && w.status.not) rows = rows.filter(r => r.status !== w.status.not);
        if (w.triageCategory) rows = rows.filter(r => r.triageCategory === w.triageCategory);
        if (w.patientId) rows = rows.filter(r => r.patientId === w.patientId);
      }
      // ordering: createdAt asc/desc
      if (opts.orderBy && opts.orderBy.createdAt) {
        const dir = (opts.orderBy.createdAt as any) === 'asc' ? 1 : -1;
        rows.sort((a,b) => dir * (a.createdAt.getTime() - b.createdAt.getTime()));
      }
      return rows;
    },

    async update(opts: any) {
      const id = opts.where.id;
      const idx = inMemory.triageAssessments.findIndex(r => r.id === id);
      if (idx === -1) throw new Error('Not found');
      const updated = { ...inMemory.triageAssessments[idx], ...opts.data, updatedAt: new Date() };
      inMemory.triageAssessments[idx] = updated;
      if (opts.include && opts.include.patient) updated.patient = null;
      return updated;
    },

    async groupBy(opts: any) {
      const by = opts.by as string[];
      if (by.length === 1 && by[0] === 'triageCategory') {
        const map = new Map<string, number>();
        for (const r of inMemory.triageAssessments) {
          if (opts.where && opts.where.status && opts.where.status.not && r.status === opts.where.status.not) continue;
          const key = r.triageCategory ?? 'UNKNOWN';
          map.set(key, (map.get(key) || 0) + 1);
        }
        const out: any[] = [];
        for (const [k,v] of map) out.push({ triageCategory: k, _count: { id: v } });
        return out;
      }
      return [];
    },
  };

  const hospitalResource = {
    async findMany(opts: any = {}) {
      let rows = [...(inMemory as any).hospitalResources];
      if (opts.where) {
        const w = opts.where;
        if (w.type && w.type.in) rows = rows.filter((r: any) => (w.type.in as string[]).includes(r.type));
        if (w.status) rows = rows.filter((r: any) => r.status === w.status);
        if (w.id && w.id.in) rows = rows.filter((r: any) => (w.id.in as string[]).includes(r.id));
      }
      return rows;
    },
    async findUnique(opts: any) { const where = opts.where || {}; return (inMemory as any).hospitalResources.find((r: any) => r.id === where.id) ?? null; },
    async create(opts: any) { const data = opts.data || opts; const rec = { id: makeId(), createdAt: new Date(), updatedAt: new Date(), ...data }; (inMemory as any).hospitalResources.push(rec); return rec; },
    async update(opts: any) { const id = opts.where.id; const idx = (inMemory as any).hospitalResources.findIndex((r: any) => r.id === id); if (idx === -1) throw new Error('Not found'); (inMemory as any).hospitalResources[idx] = { ...(inMemory as any).hospitalResources[idx], ...opts.data, updatedAt: new Date() }; return (inMemory as any).hospitalResources[idx]; },
    async updateMany(opts: any) { const ids = opts.where?.id?.in || []; const status = opts.data?.status; for (const id of ids) { const idx = (inMemory as any).hospitalResources.findIndex((r: any) => r.id === id); if (idx !== -1) { (inMemory as any).hospitalResources[idx].status = status; (inMemory as any).hospitalResources[idx].updatedAt = new Date(); } } return { count: ids.length }; },
    async delete(opts: any) { const id = opts.where.id; const idx = (inMemory as any).hospitalResources.findIndex((r: any) => r.id === id); if (idx === -1) throw new Error('Not found'); const [del] = (inMemory as any).hospitalResources.splice(idx,1); return del; },
  };

  const resourceAllocation = {
    async create(opts: any) { const data = opts.data || opts; const rec = { id: makeId(), createdAt: new Date(), updatedAt: new Date(), allocatedAt: new Date(), releasedAt: null, ...data }; (inMemory as any).resourceAllocations.push(rec); return rec; },
    async createMany(opts: any) { const data = opts.data || opts; for (const d of data) { (inMemory as any).resourceAllocations.push({ id: makeId(), createdAt: new Date(), updatedAt: new Date(), allocatedAt: new Date(), releasedAt: null, ...d }); } return { count: data.length }; },
    async findMany(opts: any = {}) { let rows = [...(inMemory as any).resourceAllocations]; if (opts.where) { const w = opts.where; if (w.resourceId) rows = rows.filter((r: any) => r.resourceId === w.resourceId); if (w.patientId) rows = rows.filter((r: any) => r.patientId === w.patientId); if (w.recommendationId) rows = rows.filter((r: any) => r.recommendationId === w.recommendationId); if (w.status && w.status.in) rows = rows.filter((r: any) => (w.status.in as string[]).includes(r.status)); } return rows.map((r: any) => ({ ...r, resource: (inMemory as any).hospitalResources.find((h: any) => h.id === r.resourceId) })); },
    async updateMany(opts: any) { const w = opts.where || {}; const ids = w.recommendationId ? (inMemory as any).resourceAllocations.filter((r: any) => r.recommendationId === w.recommendationId).map((r: any)=>r.id) : (w.resourceId && w.resourceId.in ? w.resourceId.in : []); for (const id of ids) { const idx = (inMemory as any).resourceAllocations.findIndex((r: any)=>r.id===id); if (idx!==-1) { (inMemory as any).resourceAllocations[idx] = { ...(inMemory as any).resourceAllocations[idx], ...opts.data, updatedAt: new Date() }; } } return { count: ids.length }; },
  };

  const doctor = {
    async findMany(opts: any = {}) { let rows = [...(inMemory as any).doctors]; if (opts.select) { return rows.map(r => ({ id: r.id, firstName: r.firstName, lastName: r.lastName, currentPatients: r.currentPatients, maxPatients: r.maxPatients, availability: r.availability, department: r.department })); } if (opts.where) { const w = opts.where; if (w.isActive !== undefined) rows = rows.filter((r:any)=>r.isActive===w.isActive); if (w.availability) rows = rows.filter((r:any)=>r.availability===w.availability); if (w.OR) { /* simple OR by specialization or department */ rows = rows.filter((r:any)=> w.OR.some((cond:any)=> (cond.specialization && cond.specialization.in && cond.specialization.in.includes(r.specialization)) || (cond.department && cond.department.in && cond.department.in.includes(r.department)) )); } } return rows; },
    async findUnique(opts: any) { const where = opts.where||{}; return (inMemory as any).doctors.find((d:any)=>d.id===where.id) ?? null; },
    async create(opts: any) { const data = opts.data||opts; const rec = { id: makeId(), createdAt: new Date(), updatedAt: new Date(), ...data }; (inMemory as any).doctors.push(rec); return rec; },
    async update(opts: any) { const id = opts.where.id; const idx = (inMemory as any).doctors.findIndex((d:any)=>d.id===id); if (idx===-1) throw new Error('Not found'); (inMemory as any).doctors[idx] = { ...(inMemory as any).doctors[idx], ...opts.data, updatedAt: new Date() }; return (inMemory as any).doctors[idx]; },
  };

  const nurse = {
    async findMany(opts: any = {}) { let rows = [...(inMemory as any).nurses]; if (opts.where) { const w = opts.where; if (w.department) rows = rows.filter((r:any)=> (w.department.in||[]).includes(r.department)); if (w.availability) rows = rows.filter((r:any)=> r.availability===w.availability); } return rows; },
    async findUnique(opts: any) { const where = opts.where||{}; return (inMemory as any).nurses.find((n:any)=>n.id===where.id) ?? null; },
    async create(opts: any) { const data = opts.data||opts; const rec = { id: makeId(), createdAt: new Date(), updatedAt: new Date(), ...data }; (inMemory as any).nurses.push(rec); return rec; },
    async update(opts: any) { const id = opts.where.id; const idx = (inMemory as any).nurses.findIndex((d:any)=>d.id===id); if (idx===-1) throw new Error('Not found'); (inMemory as any).nurses[idx] = { ...(inMemory as any).nurses[idx], ...opts.data, updatedAt: new Date() }; return (inMemory as any).nurses[idx]; },
  };

  const medicalTeamRecommendation = {
    async create(opts: any) { const data = opts.data||opts; const rec = { id: makeId(), createdAt: new Date(), updatedAt: new Date(), status: data.status ?? 'PENDING', ...data }; (inMemory as any).medicalTeamRecommendations.push(rec); return rec; },
    async findMany(opts: any = {}) { let rows = [...(inMemory as any).medicalTeamRecommendations]; if (opts.where && opts.where.patientId) rows = rows.filter((r:any)=>r.patientId===opts.where.patientId); return rows; },
    async findUnique(opts: any) { const where = opts.where||{}; return (inMemory as any).medicalTeamRecommendations.find((r:any)=>r.id===where.id) ?? null; },
    async update(opts: any) { const id = opts.where.id; const idx = (inMemory as any).medicalTeamRecommendations.findIndex((r:any)=>r.id===id); if (idx===-1) throw new Error('Not found'); (inMemory as any).medicalTeamRecommendations[idx] = { ...(inMemory as any).medicalTeamRecommendations[idx], ...opts.data, updatedAt: new Date() }; return (inMemory as any).medicalTeamRecommendations[idx]; },
    async findManyRaw(opts: any = {}) { return (inMemory as any).medicalTeamRecommendations; },
  };

  const agentRecommendation = {
    async create(opts: any) { const data = opts.data||opts; const rec = { id: makeId(), createdAt: new Date(), updatedAt: new Date(), status: data.status ?? 'PENDING', ...data }; (inMemory as any).agentRecommendations.push(rec); return rec; },
    async findUnique(opts: any) { const where = opts.where||{}; return (inMemory as any).agentRecommendations.find((r:any)=>r.id===where.id) ?? null; },
    async findMany(opts: any = {}) { return [...(inMemory as any).agentRecommendations]; },
    async update(opts: any) { const id = opts.where.id; const idx = (inMemory as any).agentRecommendations.findIndex((r:any)=>r.id===id); if (idx===-1) throw new Error('Not found'); (inMemory as any).agentRecommendations[idx] = { ...(inMemory as any).agentRecommendations[idx], ...opts.data, updatedAt: new Date() }; return (inMemory as any).agentRecommendations[idx]; },
  };

  const communicationAlert = {
    async create(opts: any) { const data = opts.data||opts; const rec = { id: makeId(), createdAt: new Date(), updatedAt: new Date(), status: data.status ?? 'PENDING', deliveries: [], ...data }; (inMemory as any).communicationAlerts.push(rec); return rec; },
    async findUnique(opts: any) { const where = opts.where||{}; const r = (inMemory as any).communicationAlerts.find((a:any)=>a.id===where.id) ?? null; if (r) r.deliveries = (inMemory as any).deliveryRecords.filter((d:any)=>d.alertId===r.id); return r; },
    async update(opts: any) { const id = opts.where.id; const idx = (inMemory as any).communicationAlerts.findIndex((r:any)=>r.id===id); if (idx===-1) throw new Error('Not found'); (inMemory as any).communicationAlerts[idx] = { ...(inMemory as any).communicationAlerts[idx], ...opts.data, updatedAt: new Date() }; return (inMemory as any).communicationAlerts[idx]; },
  };

  const deliveryRecord = {
    async create(opts: any) { const data = opts.data||opts; const rec = { id: makeId(), createdAt: new Date(), updatedAt: new Date(), status: data.status ?? 'PENDING', ...data }; (inMemory as any).deliveryRecords.push(rec); return rec; },
    async update(opts: any) { const id = opts.where.id; const idx = (inMemory as any).deliveryRecords.findIndex((r:any)=>r.id===id); if (idx===-1) throw new Error('Not found'); (inMemory as any).deliveryRecords[idx] = { ...(inMemory as any).deliveryRecords[idx], ...opts.data, updatedAt: new Date() }; return (inMemory as any).deliveryRecords[idx]; },
    async findMany(opts: any = {}) { let rows = [...(inMemory as any).deliveryRecords]; if (opts.where && opts.where.alertId) rows = rows.filter((r:any)=>r.alertId===opts.where.alertId); return rows; },
  };

  const operationSnapshot = {
    async create(opts: any) { const data = opts.data||opts; const rec = { id: makeId(), createdAt: new Date(), timestamp: new Date(), ...data }; (inMemory as any).operationSnapshots.push(rec); return rec; },
    async findMany(opts: any = {}) { return [...(inMemory as any).operationSnapshots].sort((a:any,b:any)=>b.createdAt - a.createdAt).slice(0, opts.take || 50); },
  };

  const opsInsight = {
    async create(opts: any) { const data = opts.data||opts; const rec = { id: makeId(), createdAt: new Date(), ...data }; (inMemory as any).opsInsights.push(rec); return rec; },
    async findUnique(opts: any) { const where = opts.where||{}; return (inMemory as any).opsInsights.find((r:any)=>r.id===where.id) ?? null; },
  };

  const patientRiskAssessment = {
    async create(opts: any) {
      const data = opts.data || opts;
      const rec: RecordAny = {
        id: makeId(),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...data,
      };
      (inMemory as any).patientRiskAssessments.push(rec);
      return rec;
    },

    async findUnique(opts: any) {
      const where = opts.where || {};
      return (inMemory as any).patientRiskAssessments.find((r: any) => r.id === where.id) ?? null;
    },

    async findMany(opts: any = {}) {
      let rows = [...(inMemory as any).patientRiskAssessments];
      if (opts.where && opts.where.patientId) rows = rows.filter((r: any) => r.patientId === opts.where.patientId);
      if (opts.orderBy && opts.orderBy.createdAt) {
        const dir = (opts.orderBy.createdAt as any) === 'asc' ? 1 : -1;
        rows.sort((a: any,b: any) => dir * (a.createdAt.getTime() - b.createdAt.getTime()));
      }
      return rows;
    },
  };

  const prismaMock = { triageAssessment, patientRiskAssessment, hospitalResource, resourceAllocation, doctor, nurse, medicalTeamRecommendation, agentRecommendation, communicationAlert, deliveryRecord, operationSnapshot, opsInsight } as any;

  // Basic $transaction runner for atomic flows
  prismaMock.$transaction = async (fn: any) => {
    if (typeof fn === 'function') return await fn(prismaMock);
    return fn;
  };

  // Basic $queryRaw to support staff availability union used in teamRepository
  prismaMock.$queryRaw = async (q: any) => {
    // Return combined doctor/nurse list
    const docs = (inMemory as any).doctors.map((d: any) => ({ id: d.id, firstName: d.firstName, lastName: d.lastName, availability: d.availability, role: 'DOCTOR' }));
    const nurses = (inMemory as any).nurses.map((n: any) => ({ id: n.id, firstName: n.firstName, lastName: n.lastName, availability: n.availability, role: 'NURSE' }));
    return [...docs, ...nurses];
  };
  prisma = prismaMock;
  globalForPrisma.prisma = prisma;
}
