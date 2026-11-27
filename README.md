# GridCare – Electrical Asset Inventory & Maintenance Planner

GridCare is a full-stack web application designed to organize electrical asset information, record condition assessments, prioritize potential risks, and plan maintenance activities.

## Features

- Dashboard for an overview of electrical assets and maintenance information.
- Asset inventory and equipment details.
- Asset health and condition tracking.
- Diagnostic measurement records.
- Risk prioritization.
- Maintenance planning and status tracking.

## Technology Stack

**Frontend**
- React
- Vite
- JavaScript
- CSS

**Backend**
- Python
- FastAPI
- SQLAlchemy

**Database**
- SQLite (development configuration, if applicable)

## Project Structure

```text
GridCare/
├── backend/
│   ├── app/
│   └── ...
├── frontend/
│   ├── src/
│   ├── public/
│   └── ...
├── .gitignore
└── README.md
```

## How to Run Locally

### Prerequisites

- Python 3.10 or later
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/bathlamuskan11-bot/GridCare.git
cd GridCare
```

### 2. Start the backend

Open a terminal:

```bash
cd backend
python -m venv .venv
```

Activate the environment on Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn app.main:app --reload
```

The backend API documentation should be available at:

http://127.0.0.1:8000/docs

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Project Purpose

GridCare demonstrates the application of software engineering to electrical asset management. It aims to make asset information, condition records, risk indicators, and maintenance activities easier to organize and monitor.

## Future Enhancements

- Historical asset health trends.
- More advanced diagnostic analytics.
- Role-based access control.
- Production database integration.
- Cloud deployment.

## Disclaimer

GridCare is an educational prototype. Its risk indicators are intended for demonstration and decision support, not as a substitute for professional electrical inspection or engineering judgment.
