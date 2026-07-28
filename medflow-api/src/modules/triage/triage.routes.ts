import { Router } from 'express';
import { triageController } from './triage.controller';
import { validate } from '../../middleware/validate';
import {
  triageRequestSchema,
  triageConfirmSchema,
  triageReviseSchema,
} from './triage.validator';

const router = Router();

// ─── Agent ────────────────────────────────────────────────────────────────────
// POST   /api/triage/assess
router.post('/assess', validate(triageRequestSchema), triageController.assess);

// POST   /api/triage/confirm
router.post('/confirm', validate(triageConfirmSchema), triageController.confirm);

// PATCH  /api/triage/revise
router.patch('/revise', validate(triageReviseSchema), triageController.revise);

// ─── Queries ──────────────────────────────────────────────────────────────────
// GET    /api/triage/queue
router.get('/queue', triageController.getQueue);

// GET    /api/triage/pending
router.get('/pending', triageController.getPending);

// GET    /api/triage/stats
router.get('/stats', triageController.getStats);

// GET    /api/triage/patient/:patientId
router.get('/patient/:patientId', triageController.getByPatient);

// GET    /api/triage/category/:category
router.get('/category/:category', triageController.getByCategory);

// GET    /api/triage/:id
router.get('/:id', triageController.getById);

// PATCH  /api/triage/:id/close
router.patch('/:id/close', triageController.close);

export default router;
