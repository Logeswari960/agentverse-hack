import { Request, Response } from 'express';
import { agentService } from './agent.service';
import { asyncHandler } from '../../middleware/asyncHandler';

export const agentController = {
  recommend: asyncHandler(async (req: Request, res: Response) => {
    const result = await agentService.recommend(req.body);
    res.status(201).json(result);
  }),

  decide: asyncHandler(async (req: Request, res: Response) => {
    const result = await agentService.decide(req.body);
    res.json(result);
  }),

  getRecommendation: asyncHandler(async (req: Request, res: Response) => {
    const rec = await agentService.getRecommendation(req.params.id);
    if (!rec) return res.status(404).json({ message: 'Recommendation not found' });
    res.json(rec);
  }),

  getByPatient: asyncHandler(async (req: Request, res: Response) => {
    const recs = await agentService.getRecommendationsByPatient(req.params.patientId);
    res.json(recs);
  }),

  getPending: asyncHandler(async (_req: Request, res: Response) => {
    const recs = await agentService.getPendingRecommendations();
    res.json(recs);
  }),
};
