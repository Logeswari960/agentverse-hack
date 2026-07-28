import { Router } from 'express';
import { hospitalOpsController } from './hospitalOps.controller';
import { validate } from '../../middleware/validate';
import { operationSnapshotSchema } from './hospitalOps.validator';

const router = Router();

router.post('/analyze', validate(operationSnapshotSchema), hospitalOpsController.analyze);
router.get('/insight/:id', hospitalOpsController.getInsight);
router.get('/snapshots', hospitalOpsController.listSnapshots);

export default router;
