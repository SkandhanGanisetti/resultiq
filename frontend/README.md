# ResultIQ Frontend

React + Vite + Tailwind CSS interface for the Online Examination Result and Performance Analysis System.

## Setup
1. `npm install`
2. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to your backend address
3. Make sure the backend is running and its `CLIENT_URL` is `http://localhost:5173`
4. `npm run dev` and open http://localhost:5173

## Structure
- `src/api` API client and request functions
- `src/context` authentication state
- `src/routes` protected routes
- `src/components/ui` reusable UI parts (Button, Input, Alert)
- `src/components/layout` responsive app shell (sidebar, top bar, phone tab bar)
- `src/pages` screens, grouped by role (`auth`, `admin`, `student`)
