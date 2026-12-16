# ResultIQ Backend

Express + PostgreSQL API for the Online Examination Result and Performance Analysis System.

## Setup
1. `npm install`
2. Create a PostgreSQL database named `resultiq`
3. Copy `.env.example` to `.env` and fill in `DATABASE_URL` and `JWT_SECRET`
4. `npm run db:migrate`    (creates / updates all tables; safe to run again)
5. `npm run db:seed`       (creates the first admin account and default departments)
6. `npm run db:seed:demo`  (optional: demo students, subjects, one exam with marks)
7. `npm run dev`           (starts the API)

## Endpoints (v1)
| Method | Path | Access | Description |
|---|---|---|---|
| GET | /api/v1/health | Public | API and database check |
| POST | /api/v1/auth/login | Public | Log in as admin or student |
| GET | /api/v1/auth/me | Logged in | Current user |
| POST | /api/v1/auth/register | Admin | Create a user account |

## Database
Tables are created by numbered files in `src/db/migrations/`. `npm run db:migrate` applies only the files that have not been applied yet.

| Table / view | Purpose |
|---|---|
| users | Login accounts (admin or student), linked to a student record |
| departments, students, subjects | Academic records |
| exams, exam_subjects | Examinations and their subjects with maximum and passing marks |
| marks | Marks per student per exam subject (absent flag supported) |
| grade_scale | Percentage ranges mapped to grades |
| student_exam_totals, student_exam_results (views) | Calculated total, percentage, grade, pass/fail |
