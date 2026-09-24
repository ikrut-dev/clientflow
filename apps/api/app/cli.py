import argparse
import getpass
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.auth import passwords
from app.database import engine
from app.models import AuthSession, User, Workspace


def main() -> None:
    parser = argparse.ArgumentParser(description="Manage a ClientFlow workspace.")
    commands = parser.add_subparsers(dest="command", required=True)
    owner = commands.add_parser("create-owner")
    owner.add_argument("--email", required=True)
    owner.add_argument("--name", required=True)
    owner.add_argument("--workspace", required=True)
    client = commands.add_parser("add-client")
    client.add_argument("--owner-email", required=True)
    client.add_argument("--email", required=True)
    client.add_argument("--name", required=True)
    commands.add_parser("prune-demo")
    args = parser.parse_args()
    with Session(engine) as db:
        if args.command == "prune-demo":
            db.execute(delete(AuthSession).where(AuthSession.expires_at < datetime.now(UTC)))
            result = db.execute(
                delete(Workspace).where(
                    Workspace.is_demo.is_(True),
                    Workspace.created_at < datetime.now(UTC) - timedelta(days=2),
                )
            )
            db.commit()
            print(f"Removed {result.rowcount} expired demo workspaces.")
            return
        if db.scalar(select(User).where(User.email == args.email.lower())):
            parser.error("That email is already in use.")
        password = getpass.getpass("Password (at least 12 characters): ")
        if len(password) < 12:
            parser.error("Use at least 12 characters.")
        if args.command == "create-owner":
            workspace = Workspace(name=args.workspace)
            db.add(workspace)
            db.flush()
            workspace_id, role = workspace.id, "manager"
        else:
            owner = db.scalar(
                select(User).where(User.email == args.owner_email.lower(), User.role == "manager")
            )
            if not owner:
                parser.error("Owner not found.")
            workspace_id, role = owner.workspace_id, "client"
        db.add(
            User(
                workspace_id=workspace_id,
                name=args.name,
                email=args.email.lower(),
                role=role,
                password_hash=passwords.hash(password),
            )
        )
        db.commit()
        print(f"Created {role}: {args.email}")


if __name__ == "__main__":
    main()
