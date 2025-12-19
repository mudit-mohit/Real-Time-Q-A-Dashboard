import os
from dotenv import load_dotenv
load_dotenv()
import json
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, HTTPException
from sqlalchemy import text
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import httpx
from typing import Optional
from fastapi.security import OAuth2PasswordBearer
from . import models, schemas
from .auth import get_password_hash, verify_password, create_access_token, get_current_user, decode_token
from datetime import timedelta
from fastapi import status
from .database import engine, get_db, Base

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Realtime QA Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        try:
            self.active_connections.remove(websocket)
        except ValueError:
            pass

    async def send_personal_message(self, message: dict, websocket: WebSocket):
        await websocket.send_json(message)

    async def broadcast(self, message: dict):
        living = []
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
                living.append(connection)
            except Exception:
                # drop dead connections
                pass
        self.active_connections = living


manager = ConnectionManager()

def get_suggested_answer(question_message: str) -> Optional[str]:
    # Mocked RAG/Lanchain integration; replace with real Langchain chain if desired
    return f"Mocked AI suggestion: Consider searching for '{question_message}' or consulting an expert."


@app.post("/questions", response_model=schemas.Question)
async def create_question(q: schemas.QuestionCreate, token: Optional[str] = Depends(oauth2_scheme_optional), db: Session = Depends(get_db)):
    user = None
    if token:
        payload = decode_token(token)
        if payload:
            username = payload.get('sub')
            if username:
                user = db.query(models.User).filter(models.User.username == username).first()
    author = user.username if user else (q.author or 'Anonymous')
    question = models.Question(message=q.message, user_id=user.id if user else None, author=author)
    db.add(question)
    db.commit()
    db.refresh(question)
    # Mocked RAG bonus
    suggested = get_suggested_answer(question.message)
    if suggested:
        answer = models.Answer(question_id=question.id, text=suggested, author='AI Bot')
        db.add(answer)
        db.commit()
        db.refresh(answer)
        payload_ans = {"type": "new_answer", "answer": schemas.Answer.from_orm(answer).dict()}
        await manager.broadcast(payload_ans)
    payload = {"type": "new_question", "question": schemas.Question.from_orm(question).dict()}
    await manager.broadcast(payload)
    return question


@app.get("/questions", response_model=list[schemas.Question])
def list_questions(db: Session = Depends(get_db)):
    qs = db.query(models.Question).order_by(models.Question.created_at.asc()).all()
    # eager load answers by accessing them
    for q in qs:
        _ = q.answers
        q.answers = sorted(q.answers, key=lambda a: a.votes, reverse=True)
    return qs


@app.get("/forum", response_model=list[schemas.Question])
def forum_list(db: Session = Depends(get_db)):
    # same as questions list but exposed as /forum
    qs = db.query(models.Question).order_by(models.Question.created_at.asc()).all()
    for q in qs:
        _ = q.answers
    return qs


@app.post('/auth/register', response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
def register(u: schemas.UserCreate, db: Session = Depends(get_db)):
    # basic validation
    if not u.username or not u.email or not u.password:
        raise HTTPException(status_code=400, detail='Missing fields')
    if db.query(models.User).filter((models.User.username == u.username) | (models.User.email == u.email)).first():
        raise HTTPException(status_code=400, detail='User or email already exists')
    user = models.User(username=u.username, email=u.email, hashed_password=get_password_hash(u.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post('/auth/login', response_model=schemas.Token)
def login(payload: dict, db: Session = Depends(get_db)):
    # accept username or email
    identifier = payload.get('username') or payload.get('email')
    password = payload.get('password')
    if not identifier or not password:
        raise HTTPException(status_code=400, detail='Missing credentials')
    user = db.query(models.User).filter((models.User.username == identifier) | (models.User.email == identifier)).first()
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(status_code=401, detail='Invalid credentials')
    token = create_access_token({'sub': user.username}, expires_delta=timedelta(hours=8))
    return { 'access_token': token, 'token_type': 'bearer' }


@app.post("/questions/{question_id}/answer", response_model=schemas.Question)
async def mark_answered(question_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Now requires login
    question = db.query(models.Question).filter(models.Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    question.answered = True
    question.status = 'Answered'
    db.add(question)
    db.commit()
    db.refresh(question)

    payload = {"type": "answered", "question": schemas.Question.from_orm(question).dict()}
    await manager.broadcast(payload)

    # optional webhook
    webhook_url = os.environ.get("QA_WEBHOOK_URL")
    if webhook_url:
        async with httpx.AsyncClient() as client:
            try:
                await client.post(webhook_url, json=payload, timeout=5.0)
            except Exception:
                pass

    return question


@app.post("/questions/{question_id}/answers", response_model=schemas.Answer)
async def create_answer(question_id: int, a: schemas.AnswerCreate, token: Optional[str] = Depends(oauth2_scheme_optional), db: Session = Depends(get_db)):
    question = db.query(models.Question).filter(models.Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    user = None
    if token:
        payload = decode_token(token)
        if payload:
            username = payload.get('sub')
            user = db.query(models.User).filter(models.User.username == username).first()
    author = user.username if user else (a.author or 'Anonymous')
    answer = models.Answer(question_id=question_id, text=a.text, author=author, votes=0)
    db.add(answer)
    db.commit()
    db.refresh(answer)

    # update question status if needed
    question.status = question.status or 'Pending'
    db.add(question)
    db.commit()
    db.refresh(question)

    # broadcast new answer and updated question
    payload_ans = {"type": "new_answer", "answer": schemas.Answer.from_orm(answer).dict()}
    await manager.broadcast(payload_ans)
    payload_q = {"type": "update_question", "question": schemas.Question.from_orm(question).dict()}
    await manager.broadcast(payload_q)

    return answer


@app.post("/questions/{question_id}/escalate", response_model=schemas.Question)
async def escalate(question_id: int, db: Session = Depends(get_db)):
    question = db.query(models.Question).filter(models.Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    question.status = 'Escalated'
    db.add(question)
    db.commit()
    db.refresh(question)

    payload = {"type": "escalated", "question": schemas.Question.from_orm(question).dict()}
    await manager.broadcast(payload)
    return question

@app.post("/answers/{answer_id}/upvote", response_model=schemas.Answer)
async def upvote_answer(answer_id: int, db: Session = Depends(get_db)):
    # Creative feature: upvote
    answer = db.query(models.Answer).filter(models.Answer.id == answer_id).first()
    if not answer:
        raise HTTPException(status_code=404, detail="Answer not found")
    answer.votes += 1
    db.add(answer)
    db.commit
    db.refresh(answer)
    payload = {"type": "update_answer", "answer": schemas.Answer.from_orm(answer).dict()}
    await manager.broadcast(payload)
    return answer


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # keep socket open; optionally receive pings
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)


@app.on_event("startup")
def ensure_db_schema():
    # Ensure tables exist and add missing columns for backwards compatibility
    Base.metadata.create_all(bind=engine)
    with engine.connect() as conn:
        try:
            res = conn.execute(text("PRAGMA table_info('questions')")).mappings().all()
            cols = [row['name'] for row in res]
            if 'status' not in cols:
                try:
                    conn.execute(text("ALTER TABLE questions ADD COLUMN status VARCHAR DEFAULT 'Pending'"))
                except Exception:
                    pass
        except Exception:
            pass
