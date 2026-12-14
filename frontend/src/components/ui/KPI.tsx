import React from 'react';

type KPIProps = {
  title: string;
  value: string | number;
  subtitle?: string;
};

const METRIC_LABELS: Record<string, string> = {
  count: 'Count',
  sum: 'Total',
  avg: 'Average',
  max: 'Highest',
  min: 'Lowest'
};

const formatValue = (value: string | number) => {
  const number = typeof value === 'number' ? value : value.trim() === '' ? NaN : Number(value);
  return Number.isNaN(number) ? String(value) : number.toLocaleString(undefined, { maximumFractionDigits: 1 });
};

const KPI: React.FC<KPIProps> = ({ title, value, subtitle }) => {
  return (
    <div>
      <p className="text-sm text-muted">{title}</p>
      <p className="mt-1 font-display text-5xl font-semibold tracking-tight text-brand">{formatValue(value)}</p>
      {subtitle && (
        <span className="mt-3 inline-block rounded-md bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">
          {METRIC_LABELS[subtitle.toLowerCase()] ?? subtitle}
        </span>
      )}
    </div>
  );
};

export default KPI;
