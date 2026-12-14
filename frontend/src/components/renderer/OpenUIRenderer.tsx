import React from 'react';
import { DSLNode, DSLParser } from './DSLParser';
import ComponentFactory from './ComponentFactory';
import DashboardLayout from './DashboardLayout';
import SqlCard from '../ui/SqlCard';
import { isDSLNode } from './layout';

export type OpenUIRendererProps = {
  dsl: string;
  result: Record<string, any>[];
  sql?: string;
};

const OpenUIRenderer: React.FC<OpenUIRendererProps> = ({ dsl, result, sql }) => {
  const parser = React.useMemo(() => new DSLParser(), []);
  const [ast, setAst] = React.useState<DSLNode | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    try {
      const parsed = parser.parse(dsl);
      setAst(parsed);
      setError(null);
    } catch (exception) {
      setAst(null);
      setError(exception instanceof Error ? exception.message : 'Failed to parse DSL');
    }
  }, [dsl, parser]);

  if (error) {
    return <div className="rounded-xl border border-line bg-surface p-5 text-sm text-ink">{error}</div>;
  }

  if (!ast) {
    return <div className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">Parsing Open UI DSL...</div>;
  }

  if (sql && ast.type === 'Stack') {
    return <DashboardLayout nodes={(ast.children ?? []).filter(isDSLNode)} sql={sql} result={result} />;
  }

  if (sql) {
    return (
      <div className="grid gap-5">
        <SqlCard sql={sql} />
        <ComponentFactory node={ast} result={result} />
      </div>
    );
  }

  return <ComponentFactory node={ast} result={result} />;
};

export default OpenUIRenderer;
