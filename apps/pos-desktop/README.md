# Xavissa POS desktop

Electron desktop shell with a React point-of-sale screen.

```bash
pnpm --filter pos-desktop dev
```

Use `pnpm --filter pos-desktop dev:renderer` to preview the renderer without
starting Electron, `pnpm --filter pos-desktop build` to build the app, and
`pnpm --filter pos-desktop typecheck` to check its TypeScript.

The desktop initializes a SQLite database in Electron's user data directory.
It stores the initial setup and a local demonstration catalog for the R1
Mercearia and Boutique modules. A store can enable both when its license allows
it. Mercearia supports unit and manually weighed demo items; Boutique supports
size/color variants, variant barcodes, demo stock, and collections. Pharmacy and
Restaurant/bar remain marked as R2 until their legal and operational flows are
validated.

The admin portal registers the store and issues its license before desktop
installation. The first-run wizard asks for the code of the agent performing the
installation and the license key. The API only continues when the agent is
registered and active and the license belongs to that agent, then shows the
store, plan, limits, and authorized modules returned by the server. It requires
an online `POST /setup/provision` to register the first branch, owner, and
device for that store before opening the POS. Start the API and apply its
development migration and seed as described in [`apps/api`](../api/README.md).
Demo credentials are available only in development and include the demo agent
code.

The desktop persists a stable device ID, store configuration, owner account,
and demo catalog in SQLite. The four-digit PIN is stored as a salted scrypt hash
locally and by the API; local PIN authentication works offline and locks for
five minutes after five failed attempts. Existing configuration and catalog
data are preserved when an older installation completes owner provisioning.
The renderer-only browser preview has no Electron database bridge and cannot
complete device provisioning.

Checkout, sale persistence, stock movements, promotions, expiry/lot management,
exchanges/store credit, commissions, synchronization, the local hub, and
peripheral integrations are not implemented yet.
The renderer uses `http://localhost:3001` by default; set
`VITE_XAVISSA_API_URL` to override the API URL.
