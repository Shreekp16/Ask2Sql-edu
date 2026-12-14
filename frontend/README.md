# Student Performance Open UI: Frontend

Ask a question in plain English and get a dashboard back. This frontend calls the backend `/query` endpoint and renders the Open UI DSL it returns.

## Run

1. Start the backend first (from the `demo` folder): `uvicorn backend.app.main:app --reload`
2. In a second terminal:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Open http://localhost:4173

## Backend proxy

Requests to `/api/...` are forwarded to `http://127.0.0.1:8000` with the `/api` prefix removed (see `vite.config.ts`).

## Folder map

- `src/pages/Dashboard.tsx`: question box, suggestions, results, history
- `src/components/renderer/`: DSL parser and component factory
- `src/components/ui/`: card, KPI, table, tabs
- `src/components/charts/`: bar, horizontal bar, line and pie charts, plus shared colors in `palette.ts`
- `src/index.css` and `tailwind.config.js`: theme colors (light and dark) and fonts

## Features

- Suggested questions and query history
- Collapsible generated SQL
- KPI cards, sortable and searchable table, four chart types, tabs
- Light and dark mode (remembers your choice)
- Responsive layout
