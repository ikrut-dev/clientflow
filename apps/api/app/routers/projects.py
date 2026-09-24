from fastapi import APIRouter, Query
from sqlalchemy import case, func, select

from app.access import get_project, require_manager, visible_projects
from app.auth import Actor, Db
from app.models import Activity, Project, Task, User
from app.schemas import DashboardOut, ProjectIn, ProjectOut, ProjectPage, UserOut

router = APIRouter(tags=["Projects"])


def with_counts(db, projects: list[Project]) -> list[ProjectOut]:
    ids = [p.id for p in projects]
    counts = {
        row[0]: row[1:]
        for row in db.execute(
            select(
                Task.project_id,
                func.count(),
                func.sum(case((Task.status == "done", 1), else_=0)),
                func.sum(case((Task.status == "review", 1), else_=0)),
            )
            .where(Task.project_id.in_(ids))
            .group_by(Task.project_id)
        )
    }
    return [
        ProjectOut.model_validate(p).model_copy(
            update=dict(
                zip(
                    ["total_tasks", "completed_tasks", "review_tasks"],
                    counts.get(p.id, (0, 0, 0)),
                    strict=True,
                )
            )
        )
        for p in projects
    ]


@router.get("/projects", response_model=ProjectPage)
def list_projects(
    db: Db,
    actor: Actor,
    search: str = Query("", max_length=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(6, ge=1, le=50),
):
    query = visible_projects(actor)
    if search.strip():
        term = f"%{search.strip()}%"
        query = query.where(Project.name.ilike(term) | Project.company.ilike(term))
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    projects = list(
        db.scalars(
            query.order_by(Project.created_at).offset((page - 1) * page_size).limit(page_size)
        )
    )
    return ProjectPage(items=with_counts(db, projects), total=total, page=page, page_size=page_size)


@router.get("/projects/{project_id}", response_model=ProjectOut)
def project_detail(project_id: str, db: Db, actor: Actor):
    return with_counts(db, [get_project(db, actor, project_id)])[0]


@router.get("/clients", response_model=list[UserOut])
def clients(db: Db, actor: Actor):
    require_manager(actor)
    return db.scalars(
        select(User)
        .where(User.workspace_id == actor.workspace_id, User.role == "client")
        .order_by(User.name)
    ).all()


@router.post("/projects", response_model=ProjectOut, status_code=201)
def create_project(payload: ProjectIn, db: Db, actor: Actor):
    from fastapi import HTTPException

    require_manager(actor)
    client = db.get(User, payload.client_id)
    if not client or client.workspace_id != actor.workspace_id or client.role != "client":
        raise HTTPException(422, "Choose a client from your workspace.")
    project = Project(**payload.model_dump(), workspace_id=actor.workspace_id)
    db.add(project)
    db.flush()
    db.add(Activity(project_id=project.id, actor=actor.name, action="created the project"))
    db.commit()
    return project


@router.get("/dashboard", response_model=DashboardOut)
def dashboard(db: Db, actor: Actor):
    projects = list(db.scalars(visible_projects(actor).order_by(Project.created_at)))
    ids = [p.id for p in projects]
    tasks = db.scalars(select(Task).where(Task.project_id.in_(ids)).order_by(Task.due_date)).all()
    activity = db.scalars(
        select(Activity)
        .where(Activity.project_id.in_(ids))
        .order_by(Activity.created_at.desc())
        .limit(8)
    ).all()
    return DashboardOut(projects=with_counts(db, projects), tasks=tasks, activity=activity)
