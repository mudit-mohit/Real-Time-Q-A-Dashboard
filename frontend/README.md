# Realtime Q&A Dashboard (Frontend)

This workspace contains a Next.js frontend for a realtime Q&A dashboard with three pages:

- `/` — Submit a question (uses XMLHttpRequest for validation and submit)
- `/live` — Live, real-time dashboard of questions (connects to socket.io)
- `/admin` — Admin dashboard with login and ability to mark questions answered and receive notifications

Notes:
- The frontend expects API endpoints at `/api/*` and a socket.io server available on the same origin.
- To run the full stack, provide a backend that implements the following routes: `/api/validate`, `/api/questions`, `/api/questions/:id/answers`, `/api/questions/:id/escalate`, `/api/questions/:id/mark-answered`, `/api/admin/login` and exposes a socket.io server emitting `new-question`, `update-question`, and `new-answer` events.

Quick run (with backend):

```bash
npm install
npm run dev
```

The backend portion is not included in this README — you'll add it later or use the already-provided `server.js` in this workspace as a simple example.
