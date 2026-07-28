Medical Team Coordination Agent API

Overview

This module recommends the most suitable doctor and nurse for emergency patients using a configurable, explainable decision engine.

Purpose

Automatically recommend and persist recommended medical team for incoming emergency patients — balancing specialization, availability, workload, shift schedules and department resources.

Primary Endpoints

- POST /api/team/recommend
  - Input: patientId, emergencyType, severity, symptoms, vitalSigns, medicalHistory, allergies, age
  - Output: recommendationId, patientId, emergencyType, severity, recommendedDoctor, recommendedNurse, confidenceScore, reasoning, alternatives, estimatedResponseTime, status, createdAt

- POST /api/team/simulate
  - Input: same as /recommend
  - Output: Top N simulated doctor+nurse combinations with score breakdown and reasoning (preview)

- POST /api/team/top/doctors
  - Input: same as /recommend
  - Output: Top 3 doctor candidates with score breakdown, conflict flags

- POST /api/team/top/nurses
  - Input: same as /recommend
  - Output: Top 3 nurse candidates with score breakdown, conflict flags

- POST /api/team/decide
  - Input: recommendationId, status (ACCEPTED/REJECTED/OVERRIDDEN), decidedBy, overrideDoctorId?, overrideNurseId?
  - Output: Updated recommendation record

- POST /api/team/doctors
  - Create doctor (admin only)

- POST /api/team/nurses
  - Create nurse (admin only)

- GET /api/team/recommendation/:id
  - Fetch a recommendation and full explainability payload

- Dashboard & Analytics Endpoints
  - GET /api/team/dashboard/workload -> live doctor workload
  - GET /api/team/dashboard/availability -> combined staff availability
  - GET /api/team/dashboard/assignments -> recent assignment timeline
  - GET /api/team/dashboard/department-util -> department utilization
  - GET /api/team/history/recommendations/:patientId -> recommendation history for a patient

- Policy endpoints (admin only)
  - POST /api/team/policy/reload -> reload policy from disk
  - POST /api/team/policy/update -> update and persist new policy (JSON payload)

Configurable Policy

- Policy file: src/config/teamPolicy.json — controls severity weights, specialization bonuses and base response times.
- The agent reads policy at startup and falls back to sensible defaults when missing.

Integration

- Authentication: middleware/auth.ts provides lightweight header-based auth for integration points (x-user-id, x-user-role). All team endpoints require authentication.
- RBAC: authorize middleware enforces role-based access to sensitive endpoints (decide, create/update staff).
- Audit Logs: All create/decide/modify operations are audited to the AuditLog Prisma model.
- Triage Agent: Uses triage output emergencyType/severity as input to recommendations.

Testing

- Unit tests for scoring, ranking and reasoning are in src/modules/team/__tests__.
- Run tests: npm test (from medflow-api)

Policy Tuning

Adjust src/config/teamPolicy.json to tune weights and response time baselines without code changes.