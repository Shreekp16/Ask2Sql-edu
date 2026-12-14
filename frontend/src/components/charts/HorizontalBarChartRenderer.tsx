import React from 'react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { HIGHLIGHT, PALETTE, Series, toRows, tooltipProps } from './palette';

type Props = { labels: Array<string | number>; series: Series[] };

const shorten = (value: string | number) => {
  const text = String(value);
  return text.length > 16 ? `${text.slice(0, 15)}…` : text;
};

const HorizontalBarChartRenderer: React.FC<Props> = ({ labels, series }) => {
  const data = toRows(labels, series);
  const single = series.length === 1;
  const values = single ? data.map((row) => Number(row[series[0].name])) : [];
  const topIndex = single ? values.indexOf(Math.max(...values)) : -1;
  const height = Math.max(260, data.length * 36 + 40);

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 32, left: 0, bottom: 0 }}>
          <CartesianGrid horizontal={false} strokeDasharray="3 3" />
          <XAxis type="number" tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="label" width={110} tickLine={false} axisLine={false} tickFormatter={shorten} />
          <Tooltip cursor={{ fill: 'rgb(var(--brand-soft))' }} {...tooltipProps} />
          {!single && <Legend iconType="circle" />}
          {series.map((item, index) => (
            <Bar key={item.name} dataKey={item.name} fill={PALETTE[index % PALETTE.length]} radius={[0, 6, 6, 0]} maxBarSize={22}>
              {single &&
                data.map((_, i) => <Cell key={i} fill={i === topIndex ? HIGHLIGHT : PALETTE[0]} />)}
              <LabelList dataKey={item.name} position="right" />
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default HorizontalBarChartRenderer;
