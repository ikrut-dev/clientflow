from fastapi import APIRouter, HTTPException
from sqlalchemy import select, update

from app.access import get_project, get_task
from app.auth import Actor, Db
from app.models import Activity, Comment, Task, User
from app.schemas import ActivityOut, CommentIn, CommentOut, StatusIn, TaskDetail, TaskIn, TaskOut

router = APIRouter(tags=["Tasks"])
MANAGER_TRANSITIONS = {
    "todo": {"in_progress"},
    "in_progress": {"todo", "review"},
    "review": {"in_progress"},
    "done": {"in_progress"},
}
CLIENT_TRANSITIONS = {"review": {"done", "in_progress"}}


@router.get("/projects/{project_id}/tasks", response_model=list[TaskOut])
def list_tasks(project_id: str, db: Db, actor: Actor):
    get_project(db, actor, project_id)
    return db.scalars(
        select(Task).where(Task.project_id == project_id).order_by(Task.created_at)
    ).all()


@router.post("/projects/{project_id}/tasks", response_model=TaskOut, status_code=201)
def create_task(project_id: str, payload: TaskIn, db: Db, actor: Actor):
    get_project(db, actor, project_id)
    task = Task(**payload.model_dump(), project_id=project_id)
    db.add(task)
    db.flush()
    db.add(
        Activity(
            project_id=project_id, task_id=task.id, actor=actor.name, action="created this request"
        )
    )
    db.commit()
    return task


@router.get("/tasks/{task_id}", response_model=TaskDetail)
def task_detail(task_id: str, db: Db, actor: Actor):
    task = get_task(db, actor, task_id)
    rows = db.execute(
        select(Comment, User.name)
        .join(User, Comment.author_id == User.id)
        .where(Comment.task_id == task.id)
        .order_by(Comment.created_at)
    ).all()
    comments = [
        CommentOut(id=c.id, body=c.body, author=name, created_at=c.created_at) for c, name in rows
    ]
    activity = db.scalars(
        select(Activity).where(Activity.task_id == task_id).order_by(Activity.created_at.desc())
    ).all()
    return TaskDetail(
        task=TaskOut.model_validate(task),
        comments=comments,
        activity=[ActivityOut.model_validate(a) for a in activity],
    )


@router.patch("/tasks/{task_id}/status", response_model=TaskOut)
def change_status(task_id: str, payload: StatusIn, db: Db, actor: Actor):
    task = get_task(db, actor, task_id)
    if task.version != payload.version:
        raise HTTPException(409, "This task changed. Refresh and try again.")
    transitions = MANAGER_TRANSITIONS if actor.role == "manager" else CLIENT_TRANSITIONS
    if payload.status not in transitions.get(task.status, set()):
        raise HTTPException(403, "You cannot make this status change.")
    result = db.execute(
        update(Task)
        .where(Task.id == task.id, Task.version == payload.version)
        .values(status=payload.status, version=Task.version + 1)
    )
    if result.rowcount != 1:
        db.rollback()
        raise HTTPException(409, "This task changed. Refresh and try again.")
    label = {
        "done": "approved this task",
        "review": "submitted this task for review",
        "in_progress": "moved this task to in progress",
        "todo": "moved this task to to do",
    }[payload.status]
    db.add(Activity(project_id=task.project_id, task_id=task.id, actor=actor.name, action=label))
    db.commit()
    db.refresh(task)
    return task


@router.post("/tasks/{task_id}/comments", response_model=CommentOut, status_code=201)
def comment(task_id: str, payload: CommentIn, db: Db, actor: Actor):
    task = get_task(db, actor, task_id)
    record = Comment(task_id=task.id, author_id=actor.id, body=payload.body)
    db.add(record)
    db.add(
        Activity(
            project_id=task.project_id, task_id=task.id, actor=actor.name, action="added a comment"
        )
    )
    db.commit()
    return CommentOut(
        id=record.id, body=record.body, author=actor.name, created_at=record.created_at
    )
