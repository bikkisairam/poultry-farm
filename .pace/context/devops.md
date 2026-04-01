# DevOps Context

## Build & Run

### Local development
Backend:
```bash
cd backend
pip install -r requirements.txt
python app.py
```
Runs on `http://localhost:5000`.

Frontend:
```bash
cd frontend
npm install
npm run dev
```
Runs on `http://localhost:3000`.

The frontend dev server proxies API calls from `/api` to `http://localhost:5000` via `frontend/vite.config.js`:
```js
server: {
  port: 3000,
  proxy: {
    '/api': {
      target: 'http://localhost:5000',
      changeOrigin: true,
    },
  },
}
```

Windows convenience startup:
```bat
start.bat
```
This opens two shells, installs dependencies, starts Flask and Vite.

### Production build
Frontend static bundle:
```bash
cd frontend
npm ci
npm run build
```
Output goes to Vite’s default `frontend/dist`.

Backend production dependencies are defined in root `requirements.txt`:
```bash
pip install -r requirements.txt
```
Includes `gunicorn` for production serving.

### Production run
The deployment entrypoint is defined in `nixpacks.toml`:
```toml
[start]
cmd = "cd backend && gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --timeout 120"
```

Nixpacks build flow:
- install Node 20 in setup
- `pip install -r requirements.txt`
- `cd frontend && npm ci`
- `cd frontend && npm run build`
- run Gunicorn against `backend/app.py`

## CI/CD Pipeline

There is no CI config checked in (`.github/workflows`, GitLab CI, etc. not present), so no automated PR checks are currently defined in-repo.

Recommended minimum PR checks based on actual build steps:
1. Backend dependency install
   ```bash
   pip install -r requirements.txt
   ```
2. Frontend clean install
   ```bash
   cd frontend && npm ci
   ```
3. Frontend production build
   ```bash
   cd frontend && npm run build
   ```
4. Optional backend boot smoke test
   ```bash
   cd backend && python app.py
   ```
   or
   ```bash
   cd backend && gunicorn app:app --bind 127.0.0.1:8000
   ```

### Deployment trigger
Deployment is implied to be platform-driven via `nixpacks.toml` (likely Railway/Render-style Nixpacks deployment). Typical trigger:
- push/merge to the deployment branch used by the hosting provider
- hosting platform rebuilds using `nixpacks.toml`

Because no pipeline file exists, branch rules and deploy triggers are external to the repo and should be verified in the hosting platform settings.

## Infrastructure

### Application components
- **Backend**: Flask app in `backend/app.py`
- **Frontend**: React/Vite app in `frontend/`
- **Production app server**: Gunicorn
- **Database**: SQLite, auto-created as `backend/farm.db` per `README.md`

### Container/build system
`nixpacks.toml` is the infrastructure contract for build/runtime:
```toml
[phases.setup]
nixPkgs = ["nodejs_20"]
```
This ensures Node 20 is present for frontend build. Python is assumed from platform base image.

### Database
- SQLite file stored on local disk: `backend/farm.db`
- This is suitable for single-instance or low-scale deployment only
- Risk: ephemeral disk on many PaaS platforms can wipe DB on redeploy/restart unless a persistent volume is attached

### Environment variables
Confirmed required:
- `PORT` used by Gunicorn in `nixpacks.toml`

Likely runtime config should be checked in `backend/app.py` for:
- Flask debug mode
- DB URI overrides
- CORS origin configuration

From the provided files, no explicit environment variable documentation exists beyond `PORT`. If deploying to production, inspect `backend/app.py` and externalize any hardcoded config.

## Observability

### Logging
No explicit logging configuration is present in the provided files.
Current expectation:
- Flask/Gunicorn logs go to stdout/stderr
- platform log collector should ingest process logs

Recommended operational baseline:
- capture Gunicorn access/error logs from container stdout
- ensure Flask exceptions are not swallowed silently
- add structured request logging in `backend/app.py` if needed

### Metrics
No metrics stack is configured:
- no Prometheus client
- no APM agent
- no custom application metrics

At minimum, rely on hosting platform metrics for:
- CPU
- memory
- restart count
- response latency
- HTTP error rate

### Health checks
No health endpoint is visible from provided frontend files, and no health-check config is present.
Recommend adding a lightweight backend endpoint such as:
- `GET /api/health` returning `200 OK`

Then configure the hosting provider health check against that endpoint.

### Alerting
No alerting configuration exists in-repo.
Recommended platform alerts:
- app unavailable / failed health check
- restart loop
- high 5xx rate
- disk full risk if SQLite persists locally

## Deployment Risks

### 1. SQLite persistence
Biggest operational risk.
The app uses SQLite (`backend/farm.db`). On ephemeral filesystems, data may be lost during:
- redeploys
- instance replacement
- scaling events
- platform restarts

Mitigation:
- mount persistent storage, or
- migrate to managed Postgres/MySQL before production use

### 2. Database migrations
No migration framework is present:
- no Alembic
- no Flask-Migrate
- no migration scripts

Any schema change in `backend/app.py` models may require manual DB recreation or manual SQL updates. This is a deployment risk because production upgrades can break existing DB files.

Mitigation:
- add Flask-Migrate/Alembic
- version schema changes
- back up `farm.db` before deploys

### 3. Frontend/backend integration in production
Frontend API calls use relative `/api` paths in `frontend/src/api.js`:
```js
const API = axios.create({ baseURL: '/api' })
```
This works if production serves frontend and backend from the same origin or routes `/api` correctly. If frontend is hosted separately, requests will fail without:
- reverse proxy routing, or
- environment-based API base URL

### 4. Missing CI enforcement
No CI file is committed, so build breakages may only appear at deploy time. In particular:
- frontend build regressions
- dependency lockfile drift
- backend startup issues

### 5. Environment-specific config
Watch for:
- `PORT` binding in production
- CORS settings in `backend/app.py`
- Flask debug mode accidentally enabled
- file path assumptions for SQLite and generated PDFs
- write permissions in `backend/` for `farm.db`

### 6. Dependency duplication
There are two Python requirements files:
- `backend/requirements.txt`
- root `requirements.txt`

Root includes `gunicorn`; backend one does not. Local dev uses backend file, production uses root file via `nixpacks.toml`. Keep these in sync to avoid “works locally, fails in prod” drift.

## Recommended PR/Deploy Checklist

- `pip install -r requirements.txt`
- `cd frontend && npm ci`
- `cd frontend && npm run build`
- verify backend starts with Gunicorn:
  ```bash
  cd backend && gunicorn app:app --bind 127.0.0.1:8000
  ```
- confirm persistent storage for `backend/farm.db`
- verify `/api` routing works in production
- back up DB before any schema/model change