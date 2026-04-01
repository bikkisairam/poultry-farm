# Engineering Context

## Tech Stack

### Backend
- **Language:** Python
- **Framework:** Flask
- **ORM / DB:** `flask-sqlalchemy` with **SQLite**
  - Database file is created as `backend/farm.db` per `README.md`
- **CORS:** `flask-cors`
- **PDF generation:** `reportlab`
- **Production server:** `gunicorn`
  - Started via `nixpacks.toml` using `gunicorn app:app`

Relevant files:
- `backend/app.py`
- `backend/requirements.txt`
- `requirements.txt`

### Frontend
- **Language:** JavaScript
- **Framework:** React 18
- **Build tool / dev server:** Vite
- **Routing:** `react-router-dom`
- **HTTP client:** `axios`
- **Styling:** Tailwind CSS + PostCSS + Autoprefixer

Relevant files:
- `frontend/package.json`
- `frontend/vite.config.js`
- `frontend/src/api.js`
- `frontend/src/App.jsx`

---

## Architecture

This is a **2-part app**:
1. **Flask API backend** in `backend/`
2. **React SPA frontend** in `frontend/`

### Backend structure

Backend code is currently centralized in a single file:

- `backend/app.py`
  - Owns Flask app creation
  - Owns SQLAlchemy setup
  - Owns database models
  - Owns API route handlers
  - Owns PDF receipt generation

From the frontend API contract, `backend/app.py` exposes at least these endpoints:
- `GET /api/dashboard`
- `GET /api/buyers`
- `GET /api/transactions`
- `POST /api/transactions`
- `GET /api/transactions/<id>`
- `GET /api/transactions/<id>/pdf`

Based on the UI, backend responsibilities likely split conceptually as:
- **Dashboard data aggregation**
  - today’s totals
  - recent transactions
- **Buyer lookup**
  - search/autocomplete for returning buyers
- **Transaction persistence**
  - buyer info
  - truck number
  - price per kg
  - box rows
  - computed totals
- **Receipt PDF generation**
  - downloadable PDF for a single transaction

Even though all this lives in `backend/app.py`, those are the main ownership areas.

### Frontend structure

Frontend is organized by feature surface:

#### App shell / routing
- `frontend/src/main.jsx`
  - React bootstrap entry
  - mounts `<App />`
- `frontend/src/App.jsx`
  - top-level router
  - shared page layout
  - route definitions
- `frontend/src/components/Navbar.jsx`
  - persistent top navigation

#### API access
- `frontend/src/api.js`
  - central axios instance
  - wraps all backend calls:
    - `getDashboard`
    - `getBuyers`
    - `getTransactions`
    - `createTransaction`
    - `getTransaction`
    - `getReceiptPDF`

This is the main frontend/backend integration boundary.

#### Pages
- `frontend/src/pages/Dashboard.jsx`
  - fetches `/api/dashboard`
  - renders today summary and recent transactions
- `frontend/src/pages/LoadingForm.jsx`
  - transaction creation flow
  - buyer/truck/box entry
  - likely uses `getBuyers` and `createTransaction`
- `frontend/src/pages/ReceiptPage.jsx`
  - fetches one transaction
  - renders receipt
  - downloads PDF
  - constructs WhatsApp share message

#### Styling
- `frontend/src/index.css`
  - Tailwind imports
  - global CSS
  - reusable `.input` component class

### Routing map

Defined in `frontend/src/App.jsx`:
- `/` → redirects to `/dashboard`
- `/dashboard` → `Dashboard`
- `/loading` → `LoadingForm`
- `/receipt/:id` → `ReceiptPage`

### Dev-time API wiring

- `frontend/vite.config.js` proxies `/api` to `http://localhost:5000`
- Frontend code always calls relative `/api/...` via axios in `frontend/src/api.js`

This means:
- React dev server runs on `3000`
- Flask runs on `5000`
- Vite proxy hides cross-origin complexity during local development

---

## Coding Conventions

## Naming patterns

### Frontend
- **Components/pages:** PascalCase file names and component names
  - `Navbar.jsx`
  - `Dashboard.jsx`
  - `LoadingForm.jsx`
  - `ReceiptPage.jsx`
- **Helpers/API functions:** camelCase
  - `getDashboard`
  - `createTransaction`
  - `getReceiptPDF`
- **Props and local variables:** camelCase
  - `buyer_name`/`truck_number` are backend payload fields, but frontend locals like `loading`, `error`, `downloadPDF`, `shareWhatsApp` use camelCase

### API/data shape
The frontend expects backend JSON keys in **snake_case**, for example:
- `buyer_name`
- `buyer_phone`
- `truck_number`
- `price_per_kg`
- `total_amount`
- `recent_transactions`

So the project convention is:
- **JS code identifiers:** camelCase
- **API payload fields from Flask:** snake_case

## Project layout rules

- Backend is not modularized yet; all server logic is in `backend/app.py`
- Frontend separates:
  - `components/` for reusable UI shell pieces
  - `pages/` for route-level screens
  - `api.js` for HTTP calls
- Global styles live in `frontend/src/index.css`
- Route definitions stay in `frontend/src/App.jsx`

## Error handling style

### Frontend
Error handling is lightweight and UI-driven:
- async fetches commonly use `.then(...).catch(...).finally(...)`
- errors are usually turned into user-friendly strings in component state
  - `Dashboard.jsx`: `setError('Failed to load dashboard. Make sure the backend is running.')`
  - `ReceiptPage.jsx`: `setError('Receipt not found.')`
- one-off action failures may use `alert(...)`
  - PDF download in `ReceiptPage.jsx`

This codebase currently favors:
- simple local component state
- no shared error abstraction
- no error boundary layer

### Backend
The backend likely returns JSON for API failures, but the frontend does not inspect structured error bodies much; it mostly handles request failure generically. When editing backend routes in `backend/app.py`, preserve stable status codes and payload shapes because frontend screens assume success response formats directly.

## Logging approach

No explicit frontend logging wrapper exists.

No logging config files are present. Backend logging, if any, would be inside `backend/app.py` via Flask/default stdout behavior. Production startup via `gunicorn` means stdout/stderr is the main likely log sink. There is no repository-level structured logging setup.

## Styling conventions

- Tailwind utility classes are used inline in JSX
- repeated input styling is centralized as `.input` in `frontend/src/index.css`
- layout uses max-width centered containers consistently:
  - navbar container and page container both use `max-w-4xl`

---

## Testing Approach

There are currently **no test files** in the repository tree and no test scripts configured.

### Present state
- **Backend:** no visible `pytest` or `unittest` setup
- **Frontend:** no visible `vitest`, `jest`, React Testing Library, Cypress, or Playwright setup
- `frontend/package.json` has only:
  - `dev`
  - `build`
  - `preview`

### Effective testing approach today
Testing is primarily **manual**:
1. Start backend: `python backend/app.py`
2. Start frontend: `cd frontend && npm run dev`
3. Verify:
   - dashboard loads
   - loading form creates transactions
   - receipt page renders
   - PDF downloads
   - WhatsApp share link opens correctly

### How to run current checks
- Frontend build validation:
  ```bash
  cd frontend
  npm run build
  ```
- Backend boot validation:
  ```bash
  cd backend
  pip install -r requirements.txt
  python app.py
  ```

### If you are adding tests
The repo does not yet define a unit/integration/e2e split. Any new tests will need new tooling and scripts added explicitly.

---

## Entry Points

## Main execution entry points

### Local development
- **Backend entry:** `backend/app.py`
  - run with `python app.py`
- **Frontend entry:** `frontend/src/main.jsx`
  - bundled/served by Vite via `npm run dev`

### One-click local startup
- `start.bat`
  - starts backend in one terminal
  - waits 4 seconds
  - starts frontend in another terminal

### Production/deployment
- `nixpacks.toml`
  - installs Python deps from root `requirements.txt`
  - installs frontend deps with `npm ci`
  - builds frontend with `npm run build`
  - starts backend with:
    ```bash
    cd backend && gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --timeout 120
    ```

## Daily-touch files

Most day-to-day development will happen in:

### Backend
- `backend/app.py`
  - all API changes
  - model/schema changes
  - receipt/PDF generation
  - dashboard aggregation logic

### Frontend
- `frontend/src/api.js`
  - add/change API calls
- `frontend/src/App.jsx`
  - add routes / app shell changes
- `frontend/src/pages/Dashboard.jsx`
  - dashboard UI and data binding
- `frontend/src/pages/LoadingForm.jsx`
  - main transaction creation workflow
- `frontend/src/pages/ReceiptPage.jsx`
  - receipt display / PDF / WhatsApp logic
- `frontend/src/components/Navbar.jsx`
  - navigation updates
- `frontend/src/index.css`
  - global styles and shared Tailwind component classes

## Key classes/functions a developer should know

### Frontend components/functions
- `App` in `frontend/src/App.jsx`
- `Navbar` in `frontend/src/components/Navbar.jsx`
- `Dashboard` in `frontend/src/pages/Dashboard.jsx`
- `LoadingForm` in `frontend/src/pages/LoadingForm.jsx`
- `ReceiptPage` in `frontend/src/pages/ReceiptPage.jsx`
- API helpers in `frontend/src/api.js`
  - `getDashboard`
  - `getBuyers`
  - `getTransactions`
  - `createTransaction`
  - `getTransaction`
  - `getReceiptPDF`

### Backend
- Flask `app` object in `backend/app.py`
- Route handlers and SQLAlchemy models defined in `backend/app.py`

Because backend code is monolithic today, `backend/app.py` is the single most important file to understand first.