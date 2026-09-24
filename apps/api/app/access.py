from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Project, Task, User


def visible_projects(actor: User):
    query = select(Project).where(Project.workspace_id == actor.workspace_id)
    return query.where(Project.client_id == actor.id) if actor.role == "client" else query


def get_project(db: Session, actor: User, project_id: str) -> Project:
    project = db.scalar(visible_projects(actor).where(Project.id == project_id))
    if project is None:
        raise HTTPException(404, "Project not found.")
    return project


def get_task(db: Session, actor: User, task_id: str) -> Task:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(404, "Task not found.")
    get_project(db, actor, task.project_id)
    return task


def require_manager(actor: User) -> None:
    if actor.role != "manager":
        raise HTTPException(403, "Only managers can do this.")
