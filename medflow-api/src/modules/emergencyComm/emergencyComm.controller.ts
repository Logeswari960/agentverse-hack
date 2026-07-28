import { Request, Response } from 'express';
import { emergencyCommService } from './emergencyComm.service';
import { asyncHandler } from '../../middleware/asyncHandler';

export const emergencyCommController = {
  send: asyncHandler(async (req: Request, res: Response) => {
    const out = await emergencyCommService.sendAlert(req.body);
    res.status(201).json(out);
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const rec = await emergencyCommService.getAlert(req.params.id);
    if (!rec) return res.status(404).json({ message: 'Alert not found' });
    res.json(rec);
  }),

  deliveries: asyncHandler(async (req: Request, res: Response) => {
    const list = await emergencyCommService.getDeliveries(req.params.alertId);
    res.json(list);
  }),
};
