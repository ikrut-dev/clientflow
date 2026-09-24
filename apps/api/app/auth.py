import hashlib
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, Response
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import AuthSession, User

Db = Annotated[Session, Depends(get_db)]
passwords = PasswordHash.recommended()
DUMMY_HASH = passwords.hash(secrets.token_urlsafe(32))


def digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def current_session(db: Db, cf_session: Annotated[str | None, Cookie()] = None) -> AuthSession:
    record = db.get(AuthSession, digest(cf_session)) if cf_session else None
    if record is None or record.expires_at.replace(tzinfo=UTC) <= datetime.now(UTC):
        raise HTTPException(401, "Please sign in to continue.")
    return record


SessionDep = Annotated[AuthSession, Depends(current_session)]


def current_user(db: Db, session: SessionDep) -> User:
    user = db.get(User, session.user_id)
    if not user:
        raise HTTPException(401, "Please sign in to continue.")
    return user


Actor = Annotated[User, Depends(current_user)]


def issue_session(db: Session, user: User, response: Response) -> None:
    settings = get_settings()
    token = secrets.token_urlsafe(32)
    lifetime = settings.session_hours * 3600
    db.add(
        AuthSession(
            token_hash=digest(token),
            user_id=user.id,
            expires_at=datetime.now(UTC) + timedelta(seconds=lifetime),
        )
    )
    db.commit()
    response.set_cookie(
        "cf_session",
        token,
        httponly=True,
        secure=settings.secure_cookies,
        samesite="lax",
        max_age=lifetime,
        path="/api",
    )
