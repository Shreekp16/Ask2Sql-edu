# Ask2SQL Edu
Natural language to SQL for student performance analytics (FastAPI, SQLAlchemy, SQLGlot, Groq, React).

## Backend (from the project root, Windows)
    python -m venv .venv
    .venv\Scripts\activate
    pip install -r requirements.txt
    copy .env.example .env      (then add your Groq key)
    uvicorn backend.app.main:app --reload

## Frontend (second terminal)
    cd frontend
    npm install
    npm run dev

## Tests
    python -m pytest -q tests

## Security
Only single read-only queries run. Data changes and administration are not implemented.
