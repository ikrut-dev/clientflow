from datetime import date


def test_anonymous_access_is_denied(client):
    assert client.get("/api/projects").status_code == 401


def test_demo_sessions_are_isolated(manager):
    first = manager.get("/api/dashboard").json()
    project_id = first["projects"][0]["id"]
    task_id = first["tasks"][0]["id"]
    manager.post("/api/auth/demo", json={"role": "manager"})
    assert manager.get(f"/api/projects/{project_id}").status_code == 404
    assert manager.get(f"/api/tasks/{task_id}").status_code == 404
    assert manager.post(f"/api/tasks/{task_id}/comments", json={"body": "hello"}).status_code == 404
    assert manager.post(f"/api/projects/{project_id}/summary").status_code == 404


def test_client_cannot_access_another_clients_project(manager):
    projects = manager.get("/api/projects").json()["items"]
    hidden = next(p for p in projects if p["company"] == "Forma")
    manager.post("/api/auth/switch-role", json={"role": "client"})
    assert manager.get(f"/api/projects/{hidden['id']}").status_code == 404
    dashboard = manager.get("/api/dashboard").json()
    assert hidden["id"] not in {p["id"] for p in dashboard["projects"]}
    assert hidden["id"] not in {a["project_id"] for a in dashboard["activity"]}


def test_client_cannot_create_projects(manager):
    manager.post("/api/auth/switch-role", json={"role": "client"})
    response = manager.post(
        "/api/projects",
        json={
            "name": "Nope",
            "company": "Acme",
            "client_id": "anything",
            "due_date": str(date.today()),
        },
    )
    assert response.status_code == 403
    assert manager.get("/api/clients").status_code == 403


def test_request_to_approval_workflow(manager):
    manager.post("/api/auth/switch-role", json={"role": "client"})
    project = manager.get("/api/projects").json()["items"][0]
    task = manager.post(
        f"/api/projects/{project['id']}/tasks",
        json={
            "title": "Add a pricing page",
            "description": "Accessible pricing comparison",
            "due_date": str(date.today()),
        },
    ).json()
    url = f"/api/tasks/{task['id']}/status"
    assert manager.patch(url, json={"status": "in_progress", "version": 1}).status_code == 403
    manager.post("/api/auth/switch-role", json={"role": "manager"})
    assert manager.patch(url, json={"status": "in_progress", "version": 1}).status_code == 200
    assert manager.patch(url, json={"status": "review", "version": 2}).status_code == 200
    assert manager.patch(url, json={"status": "done", "version": 3}).status_code == 403
    manager.post("/api/auth/switch-role", json={"role": "client"})
    assert (
        manager.post(
            f"/api/tasks/{task['id']}/comments", json={"body": "Looks good, thank you."}
        ).status_code
        == 201
    )
    result = manager.patch(url, json={"status": "done", "version": 3})
    assert result.status_code == 200
    detail = manager.get(f"/api/tasks/{task['id']}").json()
    assert detail["task"]["status"] == "done"
    assert detail["task"]["version"] == 4
    assert detail["comments"][0]["body"] == "Looks good, thank you."
    assert len(detail["activity"]) == 5


def test_stale_status_update_returns_conflict(manager):
    task = next(t for t in manager.get("/api/dashboard").json()["tasks"] if t["status"] == "todo")
    url = f"/api/tasks/{task['id']}/status"
    assert manager.patch(url, json={"status": "in_progress", "version": 1}).status_code == 200
    assert manager.patch(url, json={"status": "review", "version": 1}).status_code == 409


def test_client_can_request_changes(manager):
    task = next(t for t in manager.get("/api/dashboard").json()["tasks"] if t["status"] == "review")
    manager.post("/api/auth/switch-role", json={"role": "client"})
    assert (
        manager.patch(
            f"/api/tasks/{task['id']}/status", json={"status": "in_progress", "version": 1}
        ).status_code
        == 200
    )


def test_cross_workspace_client_is_rejected(manager):
    foreign_client = manager.get("/api/clients").json()[0]["id"]
    manager.post("/api/auth/demo", json={})
    result = manager.post(
        "/api/projects",
        json={
            "name": "Test",
            "company": "Acme",
            "client_id": foreign_client,
            "due_date": str(date.today()),
        },
    )
    assert result.status_code == 422


def test_project_search_and_pagination(manager):
    data = manager.get("/api/projects?search=acme&page_size=1").json()
    assert data["total"] == 2
    assert len(data["items"]) == 1
    second = manager.get("/api/projects?search=acme&page_size=1&page=2").json()
    assert data["items"][0]["id"] != second["items"][0]["id"]
    assert manager.get("/api/projects?page=0").status_code == 422


def test_csrf_guard_rejects_missing_header_and_foreign_origin(manager):
    assert manager.post("/api/auth/logout", headers={"X-Clientflow": ""}).status_code == 403
    assert (
        manager.post(
            "/api/auth/logout", headers={"Origin": "https://untrusted.example"}
        ).status_code
        == 403
    )


def test_logout_invalidates_session(manager):
    token = manager.cookies.get("cf_session")
    assert manager.post("/api/auth/logout").status_code == 204
    manager.cookies.set("cf_session", token)
    assert manager.get("/api/auth/me").status_code == 401


def test_blank_comments_are_rejected(manager):
    task = manager.get("/api/dashboard").json()["tasks"][0]
    assert (
        manager.post(f"/api/tasks/{task['id']}/comments", json={"body": "   "}).status_code == 422
    )


def test_summary_without_key_is_labelled_template(manager, monkeypatch):
    from app.config import get_settings

    monkeypatch.setattr(get_settings(), "openai_api_key", "")
    project = manager.get("/api/projects").json()["items"][0]
    result = manager.post(f"/api/projects/{project['id']}/summary")
    assert result.status_code == 200
    assert result.json()["source"] == "template"
    assert project["name"] in result.json()["text"]
    manager.post("/api/auth/switch-role", json={"role": "client"})
    assert manager.post(f"/api/projects/{project['id']}/summary").status_code == 403


def test_real_account_login_and_demo_role_switch_denied(client):
    from contextlib import contextmanager

    from app.auth import passwords
    from app.database import get_db
    from app.main import app
    from app.models import User, Workspace

    with contextmanager(app.dependency_overrides[get_db])() as db:
        workspace = Workspace(name="Real studio", is_demo=False)
        db.add(workspace)
        db.flush()
        db.add(
            User(
                workspace_id=workspace.id,
                name="Owner",
                email="owner@example.com",
                role="manager",
                password_hash=passwords.hash("correct-horse-battery"),
            )
        )
        db.commit()
    assert (
        client.post(
            "/api/auth/login", json={"email": "owner@example.com", "password": "wrong"}
        ).status_code
        == 401
    )
    result = client.post(
        "/api/auth/login", json={"email": "OWNER@example.com", "password": "correct-horse-battery"}
    )
    assert result.status_code == 200
    assert result.json()["is_demo"] is False
    assert "httponly" in result.headers["set-cookie"].lower()
    assert client.post("/api/auth/switch-role", json={"role": "client"}).status_code == 403


def test_expired_session_is_denied(manager):
    from contextlib import contextmanager
    from datetime import UTC, datetime, timedelta

    from sqlalchemy import update

    from app.database import get_db
    from app.main import app
    from app.models import AuthSession

    with contextmanager(app.dependency_overrides[get_db])() as db:
        db.execute(update(AuthSession).values(expires_at=datetime.now(UTC) - timedelta(hours=1)))
        db.commit()
    assert manager.get("/api/auth/me").status_code == 401
