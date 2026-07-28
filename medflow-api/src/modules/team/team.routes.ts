import { Router } from 'express';
import { teamController } from './team.controller';
import { validate } from '../../middleware/validate';
import { authenticate, authorize } from '../../middleware/auth';
import {
  teamRecommendationRequestSchema,
  teamDecisionSchema,
  createDoctorSchema,
  updateDoctorSchema,
  createNurseSchema,
  updateNurseSchema,
} from './team.validator';

const router = Router();

// All team endpoints require authentication
router.use(authenticate);

// ─── Agent endpoints ──────────────────────────────────────────────────────────
// POST /api/team/recommend
router.post('/recommend', validate(teamRecommendationRequestSchema), teamController.recommend);

// POST /api/team/simulate - return top 3 combinations for preview (clinician/admin)
router.post('/simulate', validate(teamRecommendationRequestSchema), authorize(['clinician', 'admin']), teamController.simulate);

// POST /api/team/decide (requires clinician or admin)
router.post('/decide', validate(teamDecisionSchema), authorize(['clinician', 'admin']), teamController.decide);

// GET  /api/team/pending
router.get('/pending', authorize(['clinician', 'nurse', 'admin']), teamController.getPending);

// GET  /api/team/patient/:patientId
router.get('/patient/:patientId', authorize(['clinician', 'nurse', 'admin']), teamController.getByPatient);

// GET  /api/team/recommendation/:id
router.get('/recommendation/:id', authorize(['clinician', 'nurse', 'admin']), teamController.getRecommendation);

// Dashboard & history endpoints
router.get('/dashboard/workload', authorize(['admin','clinician']), teamController.getLiveWorkload);
router.get('/dashboard/availability', authorize(['admin','clinician']), teamController.getStaffAvailability);
router.get('/dashboard/staff-workload', authorize(['admin','clinician']), teamController.getLiveWorkload);
router.get('/dashboard/assignments', authorize(['admin','clinician']), teamController.getAssignmentHistory);
router.get('/dashboard/department-util', authorize(['admin','clinician']), teamController.getDepartmentUtil);
router.get('/history/assignments', authorize(['admin','clinician']), teamController.getAssignmentHistory);
router.get('/history/recommendations/:patientId', authorize(['admin','clinician']), teamController.getRecommendationHistory);

// Top candidates (preview)
router.post('/top/doctors', validate(teamRecommendationRequestSchema), authorize(['clinician','admin']), teamController.getTopDoctors);
router.post('/top/nurses', validate(teamRecommendationRequestSchema), authorize(['clinician','admin']), teamController.getTopNurses);

// Policy reload/update (admin)
router.post('/policy/reload', authorize(['admin']), teamController.reloadPolicy);
router.post('/policy/update', authorize(['admin']), teamController.updatePolicy);

// ─── Doctor endpoints ─────────────────────────────────────────────────────────
// GET  /api/team/doctors
router.get('/doctors', authorize(['clinician', 'admin']), teamController.getDoctors);

// POST /api/team/doctors (admin only)
router.post('/doctors', validate(createDoctorSchema), authorize(['admin']), teamController.createDoctor);

// PATCH /api/team/doctors/:id (admin only)
router.patch('/doctors/:id', validate(updateDoctorSchema), authorize(['admin']), teamController.updateDoctor);

// ─── Nurse endpoints ──────────────────────────────────────────────────────────
// GET  /api/team/nurses
router.get('/nurses', authorize(['clinician', 'admin']), teamController.getNurses);

// POST /api/team/nurses (admin only)
router.post('/nurses', validate(createNurseSchema), authorize(['admin']), teamController.createNurse);

// PATCH /api/team/nurses/:id (admin only)
router.patch('/nurses/:id', validate(updateNurseSchema), authorize(['admin']), teamController.updateNurse);

export default router;
