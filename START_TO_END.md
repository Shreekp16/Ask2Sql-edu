# Start to end (Windows, VS Code, project root)

1. Install Python and Node.js, then open this folder in VS Code.
2. Backend setup:

       python -m venv .venv
       .venv\Scripts\activate
       pip install -r requirements.txt
       copy .env.example .env

3. Put your Groq key in `.env`.
4. Upgrade the database once (keeps your data, writes student.db.backup):

       python -m backend.app.database.migrate student.db

   For a brand new empty database instead: `python -m backend.app.database.seed`
5. Test: `python -m pytest -q tests`
6. Start the backend: `uvicorn backend.app.main:app --reload`
7. Second terminal: `cd frontend`, `npm install`, `npm run dev`
8. Open the printed address and ask: "Average marks for each subject",
   "Top 3 students in each class", "Class-wise average marks".
