import { Request, Response } from 'express';
import { hospitalOpsService } from './hospitalOps.service';
import { asyncHandler } from '../../middleware/asyncHandler';

export const hospitalOpsController = {
  analyze: asyncHandler(async (req: Request, res: Response) => {
    const out = await hospitalOpsService.analyze(req.body);
    res.status(201).json(out);
  }),

  getInsight: asyncHandler(async (req: Request, res: Response) => {
    const rec = await hospitalOpsService.getInsight(req.params.id);
    if (!rec) return res.status(404).json({ message: 'Insight not found' });
    res.json(rec);
  }),

  listSnapshots: asyncHandler(async (req: Request, res: Response) => {
    const list = await hospitalOpsService.getSnapshots(Number(req.query.limit) || 50);
    res.json(list);
  }),
};
