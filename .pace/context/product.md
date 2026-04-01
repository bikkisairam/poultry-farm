# Product Context

## What This Product Does
This is a poultry farm transaction management app used to record chicken loading sales, calculate totals, and generate/share receipts. A farm operator can create a new loading by entering buyer details, truck information, price per kg, and multiple box entries containing chicken counts and weights. The system saves the transaction, shows a receipt with line-item box details and totals, lets the user download a PDF receipt or share the summary via WhatsApp, and provides a dashboard showing today’s sales metrics and recent transactions.

## Core Features
- **Dashboard with daily business summary**
  - Shows today’s transaction count, total chickens sold, total weight, and revenue.
  - Lists recent transactions with buyer name, truck number, date/time, total amount, weight, and box count.
- **New loading / transaction creation**
  - Route exists at `/loading`.
  - Captures buyer info, including **name, phone, and truck number**.
  - Supports **multiple boxes** per transaction, each with **box number, chicken count, and weight**.
  - Calculates aggregate totals and amount based on **price per kg**.
  - Saves the transaction via `POST /api/transactions`.
- **Buyer lookup / returning buyer support**
  - Frontend API supports `GET /api/buyers?q=...` for buyer search/autosuggest.
  - README explicitly calls out **auto-suggest returning buyers**.
- **Receipt view**
  - Route at `/receipt/:id`.
  - Displays receipt number, buyer info, truck, phone, date/time, price per kg, per-box breakdown, and transaction totals.
- **PDF receipt generation**
  - Frontend downloads a PDF from `GET /api/transactions/:id/pdf`.
  - File is named using transaction ID and date.
- **WhatsApp sharing**
  - Receipt page builds a prefilled WhatsApp message including receipt number, buyer/truck info, totals, and amount.
  - Opens `wa.me` using the buyer phone number when available.
- **Navigation**
  - Top nav provides direct access to **Dashboard** and **New Loading**.
  - Dashboard recent transactions link directly into receipt details.

## User Flows
- **View daily operations**
  1. User opens the app and is redirected from `/` to `/dashboard`.
  2. Dashboard fetches `/api/dashboard`.
  3. User sees today’s summary cards and a list of recent transactions.
  4. User can click a recent transaction to open its receipt page.

- **Create a new chicken loading**
  1. User clicks **New Loading** from the navbar or dashboard.
  2. User enters buyer details, truck number, price per kg, and adds one or more boxes with chicken counts and weights.
  3. The form calculates totals and total amount.
  4. User submits the form to create a transaction via `/api/transactions`.
  5. User is taken to the generated receipt page for that transaction.

- **Reuse returning buyer details**
  1. While filling the loading form, user searches for a buyer.
  2. The frontend can call `/api/buyers?q=...` to retrieve matching buyers.
  3. User selects an existing buyer to speed up entry of repeat customer information.

- **Review and distribute a receipt**
  1. User opens `/receipt/:id`, either after saving a loading or from the dashboard list.
  2. The page fetches `/api/transactions/:id`.
  3. User reviews buyer details, box-level rows, and final totals.
  4. User can:
     - return to dashboard,
     - start a new loading,
     - download a PDF receipt,
     - share the receipt summary over WhatsApp.

- **Download receipt PDF**
  1. On the receipt page, user clicks **Download PDF**.
  2. Frontend requests `/api/transactions/:id/pdf` as a blob.
  3. Browser downloads a generated PDF receipt file.

- **Share via WhatsApp**
  1. On the receipt page, user clicks **WhatsApp**.
  2. App composes a formatted sales summary message.
  3. It opens WhatsApp in a new tab/window with the message prefilled for the buyer’s number.

## Known Gaps & TODOs
- No `TODO`, `FIXME`, or `NotImplementedError` markers are visible in the provided files.
- `backend/app.py` and `frontend/src/pages/LoadingForm.jsx` were truncated in the prompt, so any such markers inside omitted portions of those files could not be verified from the provided content.