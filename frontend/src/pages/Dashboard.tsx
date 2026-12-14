import React from 'react';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle, ArrowUp, GraduationCap, Loader2, Moon, Sun } from 'lucide-react';
import SqlCard from '../components/ui/SqlCard';
import OpenUIRenderer from '../components/renderer/OpenUIRenderer';
import { query, type QueryResponse } from '../services/api';

const SUGGESTIONS = [
  'Show top 10 students by marks',
  'Average marks per subject',
  'How many students are in each class?',
  'Which subject has the lowest average marks?'
];

const getInitialDark = () => {
  try {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
  } catch {
    /* storage unavailable */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
};

const RawTable: React.FC<{ rows: Record<string, any>[] }> = ({ rows }) => {
  const columns = rows.length ? Object.keys(rows[0]) : [];
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface p-6">
      <table className="min-w-full text-left text-sm">
        <thead>
          <tr className="border-b border-line">
            {columns.map((column) => (
              <th key={column} className="py-2.5 pr-4 font-medium text-muted">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 50).map((row, index) => (
            <tr key={index} className="border-b border-line last:border-b-0">
              {columns.map((column) => (
                <td key={column} className="py-3 pr-4 tabular-nums">{String(row[column] ?? '')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const Dashboard: React.FC = () => {
  const [question, setQuestion] = React.useState('');
  const [history, setHistory] = React.useState<QueryResponse[]>([]);
  const [selected, setSelected] = React.useState(0);
  const [darkMode, setDarkMode] = React.useState(getInitialDark);

  React.useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('theme', darkMode ? 'dark' : 'light');
    } catch {
      /* storage unavailable */
    }
  }, [darkMode]);

  const mutation = useMutation({
    mutationFn: (text: string) => query(text),
    onSuccess: (data) => {
      setHistory((previous) => [data, ...previous].slice(0, 8));
      setSelected(0);
    }
  });

  const ask = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || mutation.isPending) return;
    setQuestion(trimmed);
    mutation.mutate(trimmed);
  };

  const active = history[selected] ?? null;
  const rowCount = active?.result.length ?? 0;

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 pb-16 sm:px-6 lg:px-8">
      <header className="flex items-center justify-between py-5">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-on-brand">
            <GraduationCap size={20} />
          </span>
          <span className="font-display text-lg font-semibold">Student Performance Analytics</span>
        </div>
        <button
          type="button"
          onClick={() => setDarkMode((current) => !current)}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-muted transition hover:text-ink"
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      <section className="pb-2 pt-10 sm:pt-14">
        <h1 className="max-w-3xl font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          Ask about your students’ marks.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted">
          Type a question in plain English. You get the answer as charts, tables and key numbers.
        </p>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(question);
          }}
          className="mt-8 flex items-center gap-2 rounded-2xl border border-line bg-surface p-2 pl-5 transition focus-within:border-brand focus-within:shadow-[0_5px_0_0_rgb(var(--mark))]"
        >
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Which subject has the highest average marks?"
            aria-label="Your question"
            className="min-w-0 flex-1 bg-transparent py-3 text-lg text-ink placeholder:text-muted focus:outline-none"
          />
          <button
            type="submit"
            disabled={mutation.isPending || !question.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 font-semibold text-on-brand transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {mutation.isPending ? <Loader2 size={18} className="animate-spin" /> : <ArrowUp size={18} />}
            Ask
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => ask(suggestion)}
              disabled={mutation.isPending}
              className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-muted transition hover:bg-brand-soft hover:text-ink disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </section>

      <main className="mt-10 grid gap-6" aria-live="polite">
        {mutation.isError && (
          <div role="alert" className="flex gap-3 rounded-2xl border border-line border-l-4 border-l-red-500 bg-surface p-5">
            <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-500" />
            <div>
              <p className="font-semibold">That question didn’t work</p>
              <p className="mt-1 text-sm text-muted">
                {mutation.error instanceof Error ? mutation.error.message : 'Something went wrong.'} Try rephrasing it, or ask about marks, subjects or classes.
              </p>
            </div>
          </div>
        )}

        {mutation.isPending ? (
          <div className="grid animate-pulse gap-5 lg:grid-cols-2" aria-label="Building your dashboard">
            <div className="h-72 rounded-2xl bg-brand-soft" />
            <div className="h-72 rounded-2xl bg-brand-soft" />
          </div>
        ) : active ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="max-w-3xl">
                <h2 className="font-display text-2xl font-semibold">{active.ui_plan?.title ?? active.question}</h2>
                {active.ui_plan?.description && <p className="mt-1 text-muted">{active.ui_plan.description}</p>}
              </div>
              <p className="text-sm text-muted">
                {rowCount} {rowCount === 1 ? 'row' : 'rows'} found
              </p>
            </div>

            {active.open_ui_dsl ? (
              <OpenUIRenderer dsl={active.open_ui_dsl} result={active.result} sql={active.generated_sql} />
            ) : (
              <div className="grid gap-5">
                <SqlCard sql={active.generated_sql} />
                <RawTable rows={active.result} />
              </div>
            )}

            {history.length > 1 && (
              <div className="pt-2">
                <p className="mb-2 text-sm font-medium text-muted">Earlier questions</p>
                <div className="flex flex-wrap gap-2">
                  {history.map((item, index) => (
                    <button
                      key={`${item.question}-${index}`}
                      type="button"
                      onClick={() => setSelected(index)}
                      aria-pressed={index === selected}
                      className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                        index === selected
                          ? 'border-brand bg-brand-soft text-ink'
                          : 'border-line bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      {item.question}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          !mutation.isError && (
            <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center text-muted">
              Your dashboard appears here. Pick a question above or type your own.
            </div>
          )
        )}
      </main>
    </div>
  );
};

export default Dashboard;
