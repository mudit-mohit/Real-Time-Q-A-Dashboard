# Realtime QA Backend (FastAPI)

API endpoints:
- POST /questions - body: { "message": "...", "author": "..." } 
- GET /questions - list all
- POST /questions/{id}/mark_answered - mark answered 
- POST /questions/{id}/answers - add answer
- POST /questions/{id}/escalate - escalate
- POST /answers/{id}/upvote - upvote answer
- POST /auth/register - register user
- POST /auth/login - login 

WebSocket: /ws - broadcasts new_question, answered, new_answer, escalated, update_question, update_answer
