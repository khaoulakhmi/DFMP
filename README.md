# DFMP

Internal web application of the Direction des Œuvres Universitaires to manage public
procurement for university residences and restaurants: designations, lots, products,
cahiers des charges, tendering, providers, markets (contracts), and later deliveries,
invoices and budget.

## Roles
| Role | Access |
|---|---|
| ADMIN | Everything, and the only one who manages users |
| SALES | Creates and edits procurement data (designations, lots, products, providers, cahiers des charges, tendering, markets) |
| FINANCE | Reads procurement data; will manage invoices and budget |
| ACCOUNTANT | Reads procurement data; payroll later |

## Stack
- **Backend:** Node.js, Express, TypeScript, Prisma, PostgreSQL (`/backend`)
- **Frontend:** React, Vite, TypeScript, Chakra UI v3, React Router, TanStack Query (`/frontend`)

## Getting started

### Backend
```bash
cd backend
cp .env.example .env      # then fill in the values
npm install
npx prisma migrate deploy
npx prisma db seed        # creates the admin from SEED_ADMIN_*
npm run dev
```
Environment variables: `DATABASE_URL`, `PORT`, `FRONTEND_URL`, `ACCESS_TOKEN_SECRET`,
`REFRESH_TOKEN_SECRET`, `ACCESS_TOKEN_EXPIRES_IN`, `REFRESH_TOKEN_EXPIRES_IN`, `SALT_ROUNDS`,
`SEED_ADMIN_NAME`, `SEED_ADMIN_USERNAME`, `SEED_ADMIN_PASSWORD`.

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Environment variable: `VITE_API_URL` (the backend URL, e.g. `http://localhost:4000/api`).

## Rules for contributors
- Never commit `.env` files or database dumps (`*.dump`).
- Work on a branch, then squash-merge into `main`.