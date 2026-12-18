# Xavissa Admin

The admin portal handles the first stage of onboarding: register a store, select
an available plan and agent, and issue the license key used by the desktop app.
It also manages the license plan catalogue and the network of agents, including
their limits, business modules, types, and active status.

Run the seed once, then start the API and admin app in separate terminals:

```bash
pnpm --filter admin seed:admin
```

```bash
pnpm --filter api dev
```

```bash
pnpm --filter admin dev
```

Open `http://localhost:3002`. Apply the database migration and development seed
first; setup instructions and required environment variables are in the root
[README](../../README.md).

`seed:admin` creates a development-only environment account and synchronizes
the internal API key between the API and admin environment files. It prints a
random login password and must be run before starting the services. It refuses
to run when `NODE_ENV=production`.
