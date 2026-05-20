from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    user_id: Optional[int] = None
    email: Optional[str] = None


# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    username: str

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserOut(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Project Member Schemas
class ProjectMemberOut(BaseModel):
    user_id: int
    username: str
    email: str
    role: str
    joined_at: datetime

    class Config:
        from_attributes = True


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(ProjectBase):
    pass

class ProjectOut(ProjectBase):
    id: int
    owner_id: int
    created_at: datetime
    owner: UserOut
    
    class Config:
        from_attributes = True


# Extended Project Out to include members
class ProjectDetailsOut(ProjectOut):
    members: List[ProjectMemberOut] = []

    class Config:
        from_attributes = True


# Project Member Addition
class ProjectMemberAdd(BaseModel):
    email: EmailStr
    role: str = Field("Member", pattern="^(Admin|Member)$")


# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = None
    status: str = Field("Todo", pattern="^(Todo|In Progress|Done)$")
    priority: str = Field("Medium", pattern="^(Low|Medium|High)$")
    due_date: Optional[datetime] = None
    assignee_id: Optional[int] = None

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=150)
    description: Optional[str] = None
    status: Optional[str] = Field(None, pattern="^(Todo|In Progress|Done)$")
    priority: Optional[str] = Field(None, pattern="^(Low|Medium|High)$")
    due_date: Optional[datetime] = None
    assignee_id: Optional[int] = None

class TaskStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(Todo|In Progress|Done)$")

class TaskOut(TaskBase):
    id: int
    project_id: int
    created_at: datetime
    updated_at: datetime
    assignee: Optional[UserOut] = None

    class Config:
        from_attributes = True
