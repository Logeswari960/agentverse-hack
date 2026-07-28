import { Request, Response } from 'express';
import { triageService } from './triage.service';
import { asyncHandler } from '../../middleware/asyncHandler';
import { TriageCategory } from '../../types/triage.types';

export const triageController = {
  // POST /api/triage/assess
  assess: asyncHandler(async (req: Request, res: Response) => {
    const result = await triageService.assess(req.body);
    res.status(201).json(result);
  }),

  // POST /api/triage/confirm
  confirm: asyncHandler(async (req: Request, res: Response) => {
    const result = await triageService.confirm(req.body);
    res.json(result);
  }),

  // PATCH /api/triage/revise
  revise: asyncHandler(async (req: Request, res: Response) => {
    const result = await triageService.revise(req.body);
    res.json(result);
  }),

  // GET /api/triage/:id
  getById: asyncHandler(async (req: Request, res: Response) => {
    const result = await triageService.getById(req.params.id);
    if (!result) return res.status(404).json({ message: 'Assessment not found' });
    res.json(result);
  }),

  // GET /api/triage/patient/:patientId
  getByPatient: asyncHandler(async (req: Request, res: Response) => {
    res.json(await triageService.getByPatient(req.params.patientId));
  }),

  // GET /api/triage/category/:category
  getByCategory: asyncHandler(async (req: Request, res: Response) => {
    const category = req.params.category as TriageCategory;
    res.json(await triageService.getByCategory(category));
  }),

  // GET /api/triage/queue
  getQueue: asyncHandler(async (_req: Request, res: Response) => {
    res.json(await triageService.getQueue());
  }),

  // GET /api/triage/pending
  getPending: asyncHandler(async (_req: Request, res: Response) => {
    res.json(await triageService.getPending());
  }),

  // GET /api/triage/stats
  getStats: asyncHandler(async (_req: Request, res: Response) => {
    res.json(await triageService.getStats());
  }),

  // PATCH /api/triage/:id/close
  close: asyncHandler(async (req: Request, res: Response) => {
    await triageService.close(req.params.id);
    res.status(204).send();
  }),
};
