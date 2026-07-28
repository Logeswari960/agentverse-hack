import { Request, Response, NextFunction } from 'express';
import { patientService } from './patient.service';
import { createPatientSchema, updatePatientSchema } from './patient.schema';

export const patientController = {
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const patients = await patientService.findAll();
      res.json(patients);
    } catch (err) { next(err); }
  },

  async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const patient = await patientService.findById(req.params.id);
      if (!patient) return res.status(404).json({ message: 'Patient not found' });
      res.json(patient);
    } catch (err) { next(err); }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createPatientSchema.parse(req.body);
      const patient = await patientService.create(data);
      res.status(201).json(patient);
    } catch (err) { next(err); }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updatePatientSchema.parse(req.body);
      const patient = await patientService.update(req.params.id, data);
      res.json(patient);
    } catch (err) { next(err); }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await patientService.delete(req.params.id);
      res.status(204).send();
    } catch (err) { next(err); }
  },
};
