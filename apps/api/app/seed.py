from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.models import Activity, Comment, Project, Task, User, Workspace, new_id


def create_demo(db: Session, role: str) -> User:
    workspace = Workspace(name="Studio North", is_demo=True)
    db.add(workspace)
    db.flush()
    users = [
        User(workspace_id=workspace.id, name=name, email=f"{new_id()}@demo.clientflow.test", role=r)
        for name, r in [
            ("Alex Morgan", "manager"),
            ("Jamie Chen", "client"),
            ("Morgan Lee", "client"),
        ]
    ]
    db.add_all(users)
    db.flush()
    today = date.today()
    specs = [
        (
            "Website redesign",
            "Acme Studio",
            "A sharper digital home for a brand with big ideas.",
            "blue",
            0,
            12,
        ),
        (
            "Customer portal",
            "Orbit Labs",
            "Make every customer interaction feel effortless.",
            "purple",
            0,
            24,
        ),
        (
            "Brand experience",
            "Forma",
            "A consistent visual language, from first click to final detail.",
            "orange",
            1,
            18,
        ),
        (
            "Analytics dashboard",
            "Acme Studio",
            "Turn product data into decisions that move things forward.",
            "green",
            0,
            30,
        ),
    ]
    titles = [
        [
            ("Discovery & project brief", "done"),
            ("Homepage wireframes", "done"),
            ("Design system foundations", "done"),
            ("Homepage visual design", "review"),
            ("Mobile navigation", "in_progress"),
            ("Contact form integration", "todo"),
        ],
        [
            ("User journey mapping", "done"),
            ("Account overview", "in_progress"),
            ("Billing page design", "review"),
            ("Notification preferences", "todo"),
        ],
        [
            ("Brand audit", "done"),
            ("Typography exploration", "in_progress"),
            ("Component guidelines", "todo"),
        ],
        [
            ("Metrics definition", "done"),
            ("Dashboard layout", "in_progress"),
            ("Export workflow", "todo"),
        ],
    ]
    for index, (name, company, description, color, client_index, days) in enumerate(specs):
        project = Project(
            workspace_id=workspace.id,
            client_id=users[client_index + 1].id,
            name=name,
            company=company,
            description=description,
            color=color,
            due_date=today + timedelta(days=days),
        )
        db.add(project)
        db.flush()
        for position, (title, status) in enumerate(titles[index]):
            task = Task(
                project_id=project.id,
                title=title,
                status=status,
                description=f"Deliver {title.lower()} for {company}.\n\nKeep the experience clear, accessible, and consistent across desktop and mobile. Share the result for client review before closing this task.",
                priority="high" if status == "review" else "medium",
                due_date=today + timedelta(days=position + 1),
            )
            db.add(task)
            db.flush()
            if status == "review":
                db.add(
                    Comment(
                        task_id=task.id,
                        author_id=users[0].id,
                        body="Ready for your feedback. I've included the mobile layout and addressed the notes from our last check-in.",
                    )
                )
                db.add(
                    Activity(
                        project_id=project.id,
                        task_id=task.id,
                        actor=users[0].name,
                        action=f"submitted {title.lower()} for review",
                    )
                )
        db.add(
            Activity(project_id=project.id, actor=users[0].name, action=f"created {name.lower()}")
        )
    db.commit()
    return users[0] if role == "manager" else users[1]
