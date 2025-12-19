# Realtime Q&A Dashboard

Full-stack realtime Q&A application with guest posting, answers, escalation, admin controls, and upvoting.

## Structure
- `/backend`: FastAPI backend with WebSockets
- `/frontend`: Next.js frontend

## Setup & Run

### Backendcd backend
python -m venv .venv
source .venv/bin/activate or .venv\Scripts\activate on Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

### Frontendcd frontend
npm install
npm run dev
Open http://localhost:3000

Admin login: Use /auth/login with registered credentials or the dev admin if kept.

## Features
- Real-time updates via WebSockets
- Guest & logged-in users
- Admin: Mark answered + notifications
- Upvoting on answers