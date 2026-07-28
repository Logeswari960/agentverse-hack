import { Router } from 'express';
import { emergencyCommController } from './emergencyComm.controller';
import { validate } from '../../middleware/validate';
import { alertInputSchema } from './emergencyComm.validator';

const router = Router();

router.post('/send', validate(alertInputSchema), emergencyCommController.send);
router.get('/:id', emergencyCommController.get);
router.get('/:alertId/deliveries', emergencyCommController.deliveries);

export default router;
