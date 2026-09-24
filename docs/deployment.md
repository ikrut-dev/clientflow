# Deployment

Deploy the Compose stack to a Docker host behind an HTTPS reverse proxy. Keep FastAPI private and expose only the web service. The project is also split for independent Node and Python hosts.

1. Set a strong `POSTGRES_PASSWORD` in the root `.env`.
2. Set `APP_ORIGIN` to the exact public origin and `SECURE_COOKIES=true`.
3. Start `docker compose up -d --build`.
4. Point the reverse proxy at port 3000, enable HTTPS and edge rate limiting.
5. Schedule `docker compose exec -T api python -m app.cli prune-demo` daily.

For separate hosting, set `API_URL` **when building Next.js**, run the API migration before starting it, and use managed PostgreSQL with backups. The rewrite destination is baked into the web build. Run migrations as a single release job if the API has multiple replicas.

`OPENAI_API_KEY` is optional and stays on the API. `OPENAI_MODEL` is configurable. Without a key, reports use a deterministic task summary. With a key, project names and task titles are sent to OpenAI when a manager explicitly requests a draft. Configure provider limits before exposing this feature publicly.

Create a real workspace and client accounts through the API container:

```sh
docker compose exec api python -m app.cli create-owner --email you@example.com --name 'Alex Morgan' --workspace 'Studio North'
docker compose exec api python -m app.cli add-client --owner-email you@example.com --email client@example.com --name 'Jamie Chen'
```

Both commands prompt for a password. Set `DEMO_ENABLED=false` if this is a private client installation. Registration, invitations, password recovery, email delivery, and file uploads are outside this version.

## GitHub

Create an empty `clientflow` repository in your account, then push from this directory:

```sh
git init -b main
git add .
git commit -m 'Build client project workspace'
git remote add origin git@github.com:ikrut-dev/clientflow.git
git push -u origin main
```

Add the deployed address to the repository’s Website field and pin the repository on your profile.
