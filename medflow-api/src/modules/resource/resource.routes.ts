import { Router } from 'express';
import { resourceController } from './resource.controller';
import { validate } from '../../middleware/validate';
import { createResourceSchema, updateResourceSchema } from '../agent/agent.validator';

const router = Router();

// GET  /api/resources/summary
router.get('/summary', resourceController.summary);

// GET  /api/resources/patient/:patientId/allocations
router.get('/patient/:patientId/allocations', resourceController.allocationsByPatient);

// GET  /api/resources?type=ICU_BED&status=AVAILABLE
router.get('/', resourceController.getAll);

// GET  /api/resources/:id
router.get('/:id', resourceController.getOne);

// POST /api/resources
router.post('/', validate(createResourceSchema), resourceController.create);

// PATCH /api/resources/:id
router.patch('/:id', validate(updateResourceSchema), resourceController.update);

// DELETE /api/resources/:id
router.delete('/:id', resourceController.remove);

export default router;
