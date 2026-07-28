import { Request, Response } from 'express';
import { teamService } from './team.service';
import { asyncHandler } from '../../middleware/asyncHandler';
import { auditRepository } from '../audit/audit.repository';

export const teamController = {
  // ─── Agent ──────────────────────────────────────────────────────────────────

  recommend: asyncHandler(async (req: Request, res: Response) => {
    const actor = req.user?.id;
    const result = await teamService.recommend(req.body);
    // Audit the recommendation action
    try {
      await auditRepository.create({
        userId: actor,
        action: 'RECOMMEND_MEDICAL_TEAM',
        resourceType: 'MedicalTeamRecommendation',
        resourceId: result.recommendationId,
        data: result,
      });
    } catch (e) {
      // swallow audit errors but log
      console.error('Audit log failed', e);
    }
    res.status(201).json(result);
  }),

  decide: asyncHandler(async (req: Request, res: Response) => {
    const actor = req.user?.id;
    const result = await teamService.decide(req.body);
    try {
      await auditRepository.create({
        userId: actor,
        action: 'DECIDE_MEDICAL_TEAM',
        resourceType: 'MedicalTeamRecommendation',
        resourceId: result.recommendationId,
        data: { status: result.status, decidedBy: req.body.decidedBy },
      });
    } catch (e) {
      console.error('Audit log failed', e);
    }
    res.json(result);
  }),

  getRecommendation: asyncHandler(async (req: Request, res: Response) => {
    const rec = await teamService.getRecommendation(req.params.id);
    if (!rec) return res.status(404).json({ message: 'Recommendation not found' });
    res.json(rec);
  }),

  getByPatient: asyncHandler(async (req: Request, res: Response) => {
    res.json(await teamService.getRecommendationsByPatient(req.params.patientId));
  }),

  getPending: asyncHandler(async (_req: Request, res: Response) => {
    res.json(await teamService.getPendingRecommendations());
  }),

  // Simulation endpoint
  simulate: asyncHandler(async (req: Request, res: Response) => {
    const result = await teamService.recommend(req.body as any);
    // return only the simulation part
    res.json(result.simulation ?? []);
  }),

  // Top candidates
  getTopDoctors: asyncHandler(async (req: Request, res: Response) => {
    const list = await teamService.getTopDoctors(req.body as any, 3);
    res.json(list);
  }),

  getTopNurses: asyncHandler(async (req: Request, res: Response) => {
    const list = await teamService.getTopNurses(req.body as any, 3);
    res.json(list);
  }),

  // GET live workload
  getLiveWorkload: asyncHandler(async (_req: Request, res: Response) => {
    res.json(await teamService.getLiveWorkload());
  }),

  getStaffAvailability: asyncHandler(async (_req: Request, res: Response) => {
    res.json(await teamService.getStaffAvailability());
  }),

  getAssignmentHistory: asyncHandler(async (_req: Request, res: Response) => {
    res.json(await teamService.getAssignmentHistory());
  }),

  getRecommendationHistory: asyncHandler(async (req: Request, res: Response) => {
    res.json(await teamService.getRecommendationHistory(req.params.patientId));
  }),

  getDepartmentUtil: asyncHandler(async (_req: Request, res: Response) => {
    res.json(await teamService.departmentUtilization());
  }),

  reloadPolicy: asyncHandler(async (_req: Request, res: Response) => {
    const reload = await teamService.reloadPolicy();
    res.json({ status: 'ok', policy: reload });
  }),

  updatePolicy: asyncHandler(async (req: Request, res: Response) => {
    const updated = await teamService.updatePolicy(req.body);
    res.json({ status: 'ok', policy: updated });
  }),

  // ─── Doctors ────────────────────────────────────────────────────────────────

  createDoctor: asyncHandler(async (req: Request, res: Response) => {
    const actor = req.user?.id;
    const doc = await teamService.createDoctor(req.body);
    try {
      await auditRepository.create({
        userId: actor,
        action: 'CREATE_DOCTOR',
        resourceType: 'Doctor',
        resourceId: doc.id,
        data: doc,
      });
    } catch (e) { console.error('Audit log failed', e); }
    res.status(201).json(doc);
  }),

  updateDoctor: asyncHandler(async (req: Request, res: Response) => {
    const actor = req.user?.id;
    const updated = await teamService.updateDoctor(req.params.id, req.body);
    try {
      await auditRepository.create({
        userId: actor,
        action: 'UPDATE_DOCTOR',
        resourceType: 'Doctor',
        resourceId: updated.id,
        data: req.body,
      });
    } catch (e) { console.error('Audit log failed', e); }
    res.json(updated);
  }),

  getDoctors: asyncHandler(async (req: Request, res: Response) => {
    const { department, availability } = req.query as Record<string, string>;
    res.json(await teamService.getDoctors(department, availability));
  }),

  // ─── Nurses ─────────────────────────────────────────────────────────────────

  createNurse: asyncHandler(async (req: Request, res: Response) => {
    const actor = req.user?.id;
    const nurse = await teamService.createNurse(req.body);
    try {
      await auditRepository.create({
        userId: actor,
        action: 'CREATE_NURSE',
        resourceType: 'Nurse',
        resourceId: nurse.id,
        data: nurse,
      });
    } catch (e) { console.error('Audit log failed', e); }
    res.status(201).json(nurse);
  }),

  updateNurse: asyncHandler(async (req: Request, res: Response) => {
    const actor = req.user?.id;
    const updated = await teamService.updateNurse(req.params.id, req.body);
    try {
      await auditRepository.create({
        userId: actor,
        action: 'UPDATE_NURSE',
        resourceType: 'Nurse',
        resourceId: updated.id,
        data: req.body,
      });
    } catch (e) { console.error('Audit log failed', e); }
    res.json(updated);
  }),

  getNurses: asyncHandler(async (req: Request, res: Response) => {
    const { department, availability } = req.query as Record<string, string>;
    res.json(await teamService.getNurses(department, availability));
  }),
};
