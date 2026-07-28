import { Router } from 'express';
import { agentController } from './agent.controller';
import { validate } from '../../middleware/validate';
import { patientContextSchema, decisionSchema } from './agent.validator';

const router = Router();

// POST /api/agent/recommend  — run agent for a patient
router.post('/recommend', validate(patientContextSchema), agentController.recommend);

// POST /api/agent/decide     — approve / reject / override
router.post('/decide', validate(decisionSchema), agentController.decide);

// GET  /api/agent/pending    — list all pending recommendations
router.get('/pending', agentController.getPending);

// GET  /api/agent/:id        — get single recommendation
router.get('/:id', agentController.getRecommendation);

// GET  /api/agent/patient/:patientId
router.get('/patient/:patientId', agentController.getByPatient);

export default router;
