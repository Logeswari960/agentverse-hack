# medflow-api

Backend REST API for **MedFlow Agent – Intelligent Hospital Emergency Coordination**.

## Stack
- Node.js 20 + Express 4
- TypeScript 5
- PostgreSQL 15 via Prisma ORM
- JWT Authentication
- Zod validation
- Helmet + Rate-limiting

## Getting Started

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with hot-reload |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled production build |
| `npm run prisma:migrate` | Run DB migrations |
| `npm run prisma:studio` | Open Prisma Studio |

## Health Check

```
GET /health
```
