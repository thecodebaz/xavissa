# Database package

This package owns the PostgreSQL schema and Drizzle migrations. The schema
models the BRD hierarchy (accounts, stores, and branches), plus agents, license
packages, and licenses used to validate the initial setup flow. IDs are supplied
by the application; use the exported `createId()` to generate UUIDv7 identifiers.

Generate a migration after changing the schema:

```bash
pnpm --filter @workspace/db db:generate
```

Apply committed migrations with `DATABASE_URL` set:

```bash
pnpm --filter @workspace/db db:migrate
```

The API development seed inserts an idempotent demo store, agent, package, and
trial license after migrations have been applied:

```bash
pnpm --filter api db:seed
```
