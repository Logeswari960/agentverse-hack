import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import patientRoutes  from './modules/patient/patient.routes';
import resourceRoutes from './modules/resource/resource.routes';
import agentRoutes    from './modules/agent/agent.routes';
import teamRoutes     from './modules/team/team.routes';
import triageRoutes   from './modules/triage/triage.routes';
import patientRiskRoutes from './modules/patientRisk/patientRisk.routes';
import emergencyCommRoutes from './modules/emergencyComm/emergencyComm.routes';
import hospitalOpsRoutes from './modules/hospitalOps/hospitalOps.routes';
import agentsRoutes from './modules/agents/agents.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT ?? 4000;

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN ?? '*' }));
app.use(morgan('dev'));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'medflow-api' });
});

app.use('/api/patients',  patientRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/agent',     agentRoutes);
app.use('/api/team',      teamRoutes);
app.use('/api/triage',    triageRoutes);
app.use('/api/patient-risk', patientRiskRoutes);
app.use('/api/comm', emergencyCommRoutes);
app.use('/api/ops-intel', hospitalOpsRoutes);
app.use('/api/agents', agentsRoutes);

// Global error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  const message = err instanceof Error ? err.message : 'Internal server error';
  const status  = (err as { status?: number }).status ?? 500;
  res.status(status).json({ message });
});

app.listen(PORT, () => {
  console.log(`[medflow-api] Running on http://localhost:${PORT}`);
});

export default app;
