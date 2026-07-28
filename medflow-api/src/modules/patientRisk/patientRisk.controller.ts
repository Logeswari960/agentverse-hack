import { Request, Response } from 'express';
import { patientRiskService } from './patientRisk.service';
import { asyncHandler } from '../../middleware/asyncHandler';

export const patientRiskController = {
  assess: asyncHandler(async (req: Request, res: Response) => {
    const result = await patientRiskService.assess(req.body);
    res.status(201).json(result);
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const rec = await patientRiskService.getAssessment(req.params.id);
    if (!rec) return res.status(404).json({ message: 'Assessment not found' });
    res.json(rec);
  }),

  getByPatient: asyncHandler(async (req: Request, res: Response) => {
    const items = await patientRiskService.getByPatient(req.params.patientId);
    res.json(items);
  }),
};
