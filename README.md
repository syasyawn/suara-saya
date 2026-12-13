## Backend setup (teacher authentication)
1. Install PostgreSQL and create a database named `suara_saya`.
2. In `backend/`, copy `.env.example` to `.env` and fill in your own values
   (database password, a random AUTH_TOKEN_SECRET, the team's TEACHER_INVITE_CODE).
3. Run `npm install` in `backend/` and in `frontend/`.
4. Run `npm run db:init` in `backend/` to create the tables.
5. Start the backend: `node server.js` (port 3001). Start the frontend: `npm run dev`.
6. Open `/teacher/signup`, use the invite code, and create the first teacher.
