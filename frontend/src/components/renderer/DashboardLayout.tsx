import React from 'react';
import { DSLNode } from './DSLParser';
import ComponentFactory from './ComponentFactory';
import { isKpiCard, isWide } from './layout';
import SqlCard from '../ui/SqlCard';
import DashboardCard from '../ui/DashboardCard';
import KPI from '../ui/KPI';

type Props = {
  nodes: DSLNode[];
  sql: string;
  result: Record<string, any>[];
};

// Narrow column on the left, wide column on the right (same split on both rows)
const SPLIT = 'min-[900px]:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]';

// Extra charts sit two per row; an odd one out spans the full width.
const ChartGrid: React.FC<{ nodes: DSLNode[]; result: Record<string, any>[] }> = ({ nodes, result }) =>
  nodes.length === 0 ? null : (
    <div className="grid gap-5 min-[900px]:grid-cols-2">
      {nodes.map((node, index) => (
        <div key={`chart-${index}`} className={nodes.length % 2 === 1 && index === nodes.length - 1 ? 'min-[900px]:col-span-2' : ''}>
          <ComponentFactory node={node} result={result} />
        </div>
      ))}
    </div>
  );

/**
 * Row 1:  [ SQL query ]  [ key numbers ]
 * Row 2:  [ charts    ]  [ tables      ]
 */
const DashboardLayout: React.FC<Props> = ({ nodes, sql, result }) => {
  const kpis = nodes.filter(isKpiCard);
  const rest = nodes.filter((node) => !isKpiCard(node));
  const tables = rest.filter(isWide);
  const charts = rest.filter((node) => !isWide(node));

  const render = (items: DSLNode[], prefix: string) =>
    items.map((node, index) => <ComponentFactory key={`${prefix}-${index}`} node={node} result={result} />);

  return (
    <div className="grid gap-5">
      <div className={`grid gap-5 ${SPLIT}`}>
        <SqlCard sql={sql} />
        {kpis.length > 0 ? (
          <div className={`grid gap-5 ${kpis.length > 1 ? 'sm:grid-cols-2' : ''}`}>{render(kpis, 'kpi')}</div>
        ) : (
          <DashboardCard>
            <KPI title="Results" value={result.length} subtitle={result.length === 1 ? 'row found' : 'rows found'} />
          </DashboardCard>
        )}
      </div>

      {charts.length > 0 && tables.length > 0 ? (
        <>
          <div className={`grid items-start gap-5 ${SPLIT}`}>
            <div className="grid gap-5">{render(charts.slice(0, 1), 'chart')}</div>
            <div className="grid gap-5">{render(tables, 'table')}</div>
          </div>
          <ChartGrid nodes={charts.slice(1)} result={result} />
        </>
      ) : charts.length > 0 ? (
        <ChartGrid nodes={charts} result={result} />
      ) : (
        <div className="grid gap-5">{render(tables, 'table')}</div>
      )}
    </div>
  );
};

export default DashboardLayout;
