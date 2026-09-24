from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import select

from app.auth import DUMMY_HASH, Actor, Db, SessionDep, issue_session, passwords
from app.config import get_settings
from app.models import User, Workspace
from app.schemas import DemoIn, LoginIn, SessionOut, UserOut
from app.seed import create_demo

router = APIRouter(prefix="/auth", tags=["Authentication"])


def session_payload(db, user: User) -> SessionOut:
    workspace = db.get(Workspace, user.workspace_id)
    return SessionOut(
        user=UserOut.model_validate(user), workspace=workspace.name, is_demo=workspace.is_demo
    )


@router.post("/demo", response_model=SessionOut)
def demo(payload: DemoIn, db: Db, response: Response):
    if not get_settings().demo_enabled:
        raise HTTPException(404, "Demo is disabled.")
    user = create_demo(db, payload.role)
    issue_session(db, user, response)
    return session_payload(db, user)


@router.post("/login", response_model=SessionOut)
def login(payload: LoginIn, db: Db, response: Response):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    valid = passwords.verify(
        payload.password, user.password_hash if user and user.password_hash else DUMMY_HASH
    )
    if not valid or not user or not user.password_hash:
        raise HTTPException(401, "Email or password is incorrect.")
    issue_session(db, user, response)
    return session_payload(db, user)


@router.get("/me", response_model=SessionOut)
def me(db: Db, actor: Actor):
    return session_payload(db, actor)


@router.post("/switch-role", response_model=SessionOut)
def switch_role(payload: DemoIn, db: Db, actor: Actor, session: SessionDep):
    workspace = db.get(Workspace, actor.workspace_id)
    if not workspace.is_demo:
        raise HTTPException(403, "Role switching is only available in the demo.")
    user = db.scalar(
        select(User)
        .where(User.workspace_id == workspace.id, User.role == payload.role)
        .order_by(User.name)
    )
    session.user_id = user.id
    db.commit()
    return session_payload(db, user)


@router.post("/logout", status_code=204)
def logout(db: Db, session: SessionDep, response: Response):
    db.delete(session)
    db.commit()
    response.delete_cookie("cf_session", path="/api")
