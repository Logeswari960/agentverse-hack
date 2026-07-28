import { Router } from 'express';
import { patientRiskController } from './patientRisk.controller';
import { validate } from '../../middleware/validate';
import { patientRiskInputSchema } from './patientRisk.validator';

const router = Router();

// POST /api/patient-risk/assess
router.post('/assess', validate(patientRiskInputSchema), patientRiskController.assess);
router.get('/patient/:patientId', patientRiskController.getByPatient);
router.get('/:id', patientRiskController.get);

export default router;
