# GridCare – Electrical Asset Inventory & Maintenance Planner

GridCare is a full-stack web application designed to help organize electrical asset information, monitor equipment condition, maintain diagnostic and maintenance records, and prioritize potential risks across utility substations.

The application provides a centralized interface for tracking electrical assets and supporting maintenance planning through structured information and risk-based screening.

## Features

- **Dashboard:** Overview of registered assets, equipment condition, risk assessments, and maintenance activities.
- **Asset Inventory:** Register and manage electrical equipment, including asset type, manufacturer, installation date, age, condition, criticality, and substation association.
- **Asset Health:** Monitor equipment condition and review asset-specific information.
- **Diagnostics & Evidence:** Record diagnostic measurements and associate supporting evidence with risk assessments.
- **Risk Prioritization:** Organize potential failure risks using likelihood and consequence assessments.
- **Maintenance Planner:** Create and track planned maintenance activities.
- **Maintenance History:** Record previously performed maintenance activities, including inspection, repair, testing, and reported failures.
- **Substation Management:** Organize assets according to their associated substations.

## Technology Stack

**Frontend**
- React
- Vite
- JavaScript
- CSS / Tailwind CSS (if used in the project)

**Backend**
- Python
- FastAPI
- SQLAlchemy

**Database**
- SQLite (development configuration)

## Project Structure

```text
GridCare/
├── backend/
│   ├── app/
│   ├── requirements.txt
│   └── ...
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
├── .gitignore
└── README.md
```

## How to Run Locally

### Prerequisites

- Python (version used here-Python 3.14.10)
- Node.js and npm (npm --version : 11.20.0, node --version : v26.13.1)
- Git (git version 2.56.1.windows.1)

### 1. Clone the Repository

```bash
git clone https://github.com/bathlamuskan11-bot/GridCare.git
cd GridCare
```

### 2. Set Up the Backend

Open a terminal in the project directory:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment on Windows (PowerShell):

```powershell
.venv\Scripts\Activate.ps1
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI development server:

```bash
uvicorn app.main:app --reload
```

The backend API documentation will be available at:

http://127.0.0.1:8000/docs

### 3. Set Up the Frontend

Open a second terminal in the project directory:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Project Purpose

GridCare demonstrates how software engineering can be applied to electrical asset management. It brings together asset information, condition assessments, diagnostic records, risk indicators, and maintenance activities in one application.

## Future Enhancements

- Historical asset health trends and analytics.
- More advanced diagnostic analytics.
- Role-based access control.
- Production database integration.
- Cloud deployment.

## Disclaimer

GridCare is an educational prototype. Its risk indicators are intended for demonstration and decision-support purposes only. They do not replace professional electrical inspection, detailed engineering analysis, or engineering judgment.
