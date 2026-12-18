# Xavissa

Xavissa is a point-of-sale platform with a NestJS API, a Next.js admin portal,
and an Electron desktop client.

## First-time setup

1. Install workspace dependencies with `pnpm install`.
2. Configure PostgreSQL in the repository-root `.env.local`:

   ```dotenv
   DATABASE_URL=postgresql://postgres:<password>@localhost:5432/xavissa
   ```

3. Generate the local admin account and internal API key:

   ```bash
   pnpm --filter admin seed:admin
   ```

   The command creates `apps/admin/.env.local`, adds the matching internal API
   key to the root `.env.local`, and prints the generated development login.
   Both files are ignored by Git. Run it before starting the API and admin.

4. Apply the database schema and load the development plan, agent, and demo
   license:

   ```bash
   pnpm --filter @workspace/db db:migrate
   pnpm --filter api db:seed
   ```

5. Start the API and admin app in separate terminals:

   ```bash
   pnpm --filter api dev
   pnpm --filter admin dev
   ```

   Open `http://localhost:3002` and sign in with the configured admin
   credentials. Register a store and issue its license. The license key is
   returned only when the store is created; save it for desktop activation.

6. Start the desktop app in another terminal:

   ```bash
   pnpm --filter pos-desktop dev
   ```

   Enter the license key, select an authorized supported module, review the
   store details returned by the API, then create the first branch, device,
   owner, and PIN. The initial provisioning requires the API to be online.

The desktop stores its local configuration, device identity, owner credentials,
and demo catalog in SQLite. See [the API guide](apps/api/README.md),
[the desktop guide](apps/pos-desktop/README.md), and
[the database guide](packages/db/README.md) for details.

## Development checks

```bash
pnpm typecheck
pnpm lint
pnpm build
```
