# Server Watch

Bootstrap for the home-server container dashboard. The PRD is [docs/PRD.md](docs/PRD.md); architecture and framework choices remain open.

## Local setup

Use Node.js 26 (the current LTS major) and npm:

```sh
nvm use
npm install
npm run format:check
npm run lint
npm run typecheck
npm run build
npm test
```

Copy `.env.example` to `.env` when local configuration is needed. Its entries are intentionally empty; this skeleton does not consume secrets or connect to external services.

## Workspace layout

- `shared/` — shared version and PRD requirement-ID type (`@dashboard/shared`).
- `backend/` — built-in HTTP health endpoint and container image.
- `agent/` — structured startup skeleton and container image.
- `.github/workflows/ci.yml` — formatting, lint, TypeScript, tests, and amd64 Docker build checks.
- `.github/workflows/cd.yml` — publishes backend and agent images to GHCR; Azure deployment is gated and disabled until configured.

## Enabling Azure deploys later

Create a GitHub Environment named `production`. Add these Environment **variables**:

- `ENABLE_AZURE_DEPLOY` — set to the exact string `true` to enable deployment.
- `AZURE_CONTAINER_APP_NAME` — existing Container App name.
- `AZURE_RESOURCE_GROUP` — resource group containing that app.

Add these Environment **secrets** for Azure OIDC:

- `AZURE_CLIENT_ID`
- `AZURE_TENANT_ID`
- `AZURE_SUBSCRIPTION_ID`

Configure an Azure federated identity credential for this repository's `production` environment and grant it permission to update the Container App. Ensure the Container App can pull `ghcr.io` images (make the GHCR packages public or configure its registry credentials). Keep the app at `minReplicas: 1`, `maxReplicas: 1`, and **Single active revision mode**; store runtime secrets on the Container App itself.
