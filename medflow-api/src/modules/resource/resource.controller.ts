import { Request, Response } from 'express';
import { ResourceType, ResourceStatus } from '../../types/agent.types';
import { resourceService } from './resource.service';
import { asyncHandler } from '../../middleware/asyncHandler';

export const resourceController = {
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const type   = req.query.type   as ResourceType   | undefined;
    const status = req.query.status as ResourceStatus | undefined;
    res.json(await resourceService.findAll(type, status));
  }),

  getOne: asyncHandler(async (req: Request, res: Response) => {
    res.json(await resourceService.findById(req.params.id));
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    res.status(201).json(await resourceService.create(req.body));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    res.json(await resourceService.update(req.params.id, req.body));
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await resourceService.delete(req.params.id);
    res.status(204).send();
  }),

  summary: asyncHandler(async (_req: Request, res: Response) => {
    res.json(await resourceService.getAvailabilitySummary());
  }),

  allocationsByPatient: asyncHandler(async (req: Request, res: Response) => {
    res.json(await resourceService.getAllocationsByPatient(req.params.patientId));
  }),
};
