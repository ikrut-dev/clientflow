from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints

Text120 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Status = Literal["todo", "in_progress", "review", "done"]
Priority = Literal["low", "medium", "high"]


class Record(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserOut(Record):
    id: str
    name: str
    email: str
    role: Literal["manager", "client"]


class SessionOut(BaseModel):
    user: UserOut
    workspace: str
    is_demo: bool


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=200)


class DemoIn(BaseModel):
    role: Literal["manager", "client"] = "manager"


class ProjectIn(BaseModel):
    name: Text120
    company: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
    description: str = Field(default="", max_length=3000)
    client_id: str
    due_date: date


class ProjectOut(Record):
    id: str
    name: str
    company: str
    description: str
    color: str
    client_id: str
    due_date: date
    total_tasks: int = 0
    completed_tasks: int = 0
    review_tasks: int = 0


class ProjectPage(BaseModel):
    items: list[ProjectOut]
    total: int
    page: int
    page_size: int


class TaskIn(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
    description: str = Field(default="", max_length=5000)
    priority: Priority = "medium"
    due_date: date


class TaskOut(Record):
    id: str
    project_id: str
    title: str
    description: str
    status: Status
    priority: Priority
    due_date: date
    version: int
    created_at: datetime


class StatusIn(BaseModel):
    status: Status
    version: int = Field(ge=1)


class CommentIn(BaseModel):
    body: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=3000)]


class CommentOut(BaseModel):
    id: str
    author: str
    body: str
    created_at: datetime


class ActivityOut(Record):
    id: str
    project_id: str
    task_id: str | None
    actor: str
    action: str
    created_at: datetime


class TaskDetail(BaseModel):
    task: TaskOut
    comments: list[CommentOut]
    activity: list[ActivityOut]


class DashboardOut(BaseModel):
    projects: list[ProjectOut]
    tasks: list[TaskOut]
    activity: list[ActivityOut]


class SummaryOut(BaseModel):
    text: str
    source: Literal["ai", "template"]
