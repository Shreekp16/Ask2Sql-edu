import React from 'react';
import { Check, Copy } from 'lucide-react';
import DashboardCard from './DashboardCard';

// Put each main clause on its own line so the query is easy to read.
const formatSql = (sql: string) =>
  sql.trim().replace(/\s+(FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT)\s/gi, '\n$1 ');

const SqlCard: React.FC<{ sql: string }> = ({ sql }) => {
  const [copied, setCopied] = React.useState(false);
  const formatted = formatSql(sql);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <DashboardCard>
      <div className="mb-4 flex items-start justify-between gap-3">
        <p className="font-display text-lg font-semibold text-ink">SQL behind this answer</p>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy SQL"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs text-muted transition hover:bg-brand-soft hover:text-ink"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="whitespace-pre-wrap break-words rounded-xl bg-page p-4 font-mono text-xs leading-relaxed text-ink">
        {formatted}
      </pre>
    </DashboardCard>
  );
};

export default SqlCard;
