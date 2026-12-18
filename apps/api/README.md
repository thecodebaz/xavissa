# Xavissa API

NestJS API service in the Xavissa monorepo.

```bash
pnpm --filter api dev
```

The service listens on port `3001` by default. Set `PORT` to change it.
The API and migration CLI load local settings from the repository root `.env.local`,
which is ignored by Git.
`GET /health` returns `{ "status": "ok" }`.
`GET /ready` checks PostgreSQL connectivity and requires `DATABASE_URL` to be set.
It returns HTTP 503 when the database is not configured or unavailable.

Prepare the development setup flow by applying migrations and loading the
demo store, agent, license package, and trial license:

```bash
pnpm --filter @workspace/db db:migrate
pnpm --filter api db:seed
```

The admin portal calls the protected `/admin/catalog`, `/admin/stores`,
`/admin/packages`, and `/admin/agents` endpoints using `XAVISSA_ADMIN_API_KEY`.
The package and agent endpoints support listing, creation, updates, and deletion;
items already referenced by a license cannot be deleted. Store registration
creates the account, store, and active license in one transaction. The newly
generated license key is returned once; the portal session and internal API key
are configured separately as described in the root [README](../../README.md).

The desktop calls `POST /setup/validate` with the configuration agent's code and
a license key to retrieve the registered store, plan limits, permitted modules,
and agent. The agent must exist and be active, and the license must belong to
that agent. It then completes first-run registration with
`POST /setup/provision`, which atomically creates the first branch, owner, and
device for that licensed store. Provisioning repeats the agent and license
checks, enforces the package's user/branch/device limits, and stores the owner's
PIN only as a salted scrypt hash. A persisted device ID makes retries
idempotent. The demo credentials endpoint and seed command are development-only,
and the demo response also includes the demo agent code. License validation and
provisioning remain available in production for valid licenses.

Use `pnpm --filter api build` to compile the service and
`pnpm --filter api start` to run the compiled output.
The initial PostgreSQL schema and migrations live in
[`packages/db`](../../packages/db/README.md).
