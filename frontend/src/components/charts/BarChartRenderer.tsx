import React from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { HIGHLIGHT, PALETTE, Series, toRows, tooltipProps } from './palette';

type Props = { labels: Array<string | number>; series: Series[] };

const BarChartRenderer: React.FC<Props> = ({ labels, series }) => {
  const data = toRows(labels, series);
  const single = series.length === 1;
  const values = single ? data.map((row) => Number(row[series[0].name])) : [];
  const crowded = data.length > 4 || data.some((row) => String(row.label).length > 9);
  const topIndex = single ? values.indexOf(Math.max(...values)) : -1;

  return (
    <div className="h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval={0}
            angle={crowded ? -35 : 0}
            textAnchor={crowded ? 'end' : 'middle'}
            height={crowded ? 64 : 30}
            tickFormatter={(value) => (String(value).length > 14 ? `${String(value).slice(0, 13)}…` : String(value))}
          />
          <YAxis tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: 'rgb(var(--brand-soft))' }} {...tooltipProps} />
          {!single && <Legend iconType="circle" />}
          {series.map((item, index) => (
            <Bar key={item.name} dataKey={item.name} fill={PALETTE[index % PALETTE.length]} radius={[6, 6, 0, 0]} maxBarSize={48}>
              {single &&
                data.map((_, i) => <Cell key={i} fill={i === topIndex ? HIGHLIGHT : PALETTE[0]} />)}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default BarChartRenderer;
