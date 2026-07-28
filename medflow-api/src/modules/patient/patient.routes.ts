import { Router } from 'express';
import { patientController } from './patient.controller';

const router = Router();

router.get('/',     patientController.getAll);
router.get('/:id',  patientController.getOne);
router.post('/',    patientController.create);
router.patch('/:id', patientController.update);
router.delete('/:id', patientController.remove);

export default router;
