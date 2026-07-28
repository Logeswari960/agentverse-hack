import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { triageController } from '../triage/triage.controller';
import { teamController } from '../team/team.controller';
import { agentController } from '../agent/agent.controller';
import { patientRiskController } from '../patientRisk/patientRisk.controller';
import { emergencyCommController } from '../emergencyComm/emergencyComm.controller';
import { hospitalOpsController } from '../hospitalOps/hospitalOps.controller';
import { triageRequestSchema } from '../triage/triage.validator';
import { teamRecommendationRequestSchema } from '../team/team.validator';
import { patientContextSchema } from '../agent/agent.validator';
import { patientRiskInputSchema } from '../patientRisk/patientRisk.validator';
import { alertInputSchema } from '../emergencyComm/emergencyComm.validator';
import { operationSnapshotSchema } from '../hospitalOps/hospitalOps.validator';

const router = Router();

// Emergency Triage Intelligence Agent
router.post('/emergency-triage', validate(triageRequestSchema), triageController.assess);

// Medical Team Coordination Agent
router.post('/medical-team-coordination', validate(teamRecommendationRequestSchema), teamController.recommend);

// Hospital Resource Optimization Agent
router.post('/hospital-resource-optimization', validate(patientContextSchema), agentController.recommend);

// Patient Risk Prediction Agent
router.post('/patient-risk-prediction', validate(patientRiskInputSchema), patientRiskController.assess);

// Emergency Communication Agent
router.post('/emergency-communication', validate(alertInputSchema), emergencyCommController.send);

// Hospital Operations Intelligence Agent
router.post('/hospital-operations-intelligence', validate(operationSnapshotSchema), hospitalOpsController.analyze);

export default router;
