# Poultry Farm Loading & Receipt Management System

A web application for managing chicken loading operations at a poultry farm.

## Quick Start

**Option 1: Double-click `start.bat`** — Starts both backend and frontend automatically.

**Option 2: Manual**

### Backend (Python Flask)
```bash
cd backend
pip install -r requirements.txt
python app.py
```
Runs at: http://localhost:5000

### Frontend (React)
```bash
cd frontend
npm install
npm run dev
```
Runs at: http://localhost:3000

## Features
- Record buyer info (name, phone, truck number)
- Add multiple boxes with chicken count and weight
- Auto-calculate totals and total amount
- Generate PDF receipt
- Share receipt via WhatsApp
- Dashboard with today's stats and recent transactions
- Auto-suggest returning buyers

## Tech Stack
- Frontend: React + Vite + Tailwind CSS
- Backend: Python Flask + SQLAlchemy
- Database: SQLite (auto-created as `backend/farm.db`)
- PDF: ReportLab
