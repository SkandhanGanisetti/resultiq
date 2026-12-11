# ResultIQ Backend

Express + PostgreSQL API for the Online Examination Result and Performance Analysis System.

## Setup
1. `npm install`
2. Create a PostgreSQL database named `resultiq`
3. Copy `.env.example` to `.env` and fill in `DATABASE_URL` and `JWT_SECRET`
4. `npm run db:init`   (creates tables)
5. `npm run db:seed`   (creates the first admin account)
6. `npm run dev`       (starts the API on http://localhost:5000/api/v1)

## Endpoints (v1)
| Method | Path | Access | Description |
|---|---|---|---|
| GET | /api/v1/health | Public | API and database check |
| POST | /api/v1/auth/login | Public | Log in as admin or student |
| GET | /api/v1/auth/me | Logged in | Current user |
| POST | /api/v1/auth/register | Admin | Create a user account |
