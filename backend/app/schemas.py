from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class AnswerBase(BaseModel):
    text: str
    author: Optional[str] = None

class AnswerCreate(AnswerBase):
    pass

class Answer(AnswerBase):
    id: int
    question_id: int
    votes: int = 0
    created_at: Optional[datetime]
    model_config = {"from_attributes": True}

class QuestionBase(BaseModel):
    message: str 
    author: Optional[str] = None

class QuestionCreate(QuestionBase):
    pass

class Question(QuestionBase):
    id: int
    user_id: Optional[int] = None
    answered: bool
    status: Optional[str]
    created_at: Optional[datetime]
    answers: List[Answer] = []
    model_config = {"from_attributes": True}

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    created_at: Optional[datetime]
    model_config = {"from_attributes": True}

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
