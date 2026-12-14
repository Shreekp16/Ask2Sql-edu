import React from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PALETTE, Series, toRows, tooltipProps } from './palette';

type Props = { labels: Array<string | number>; series: Series[] };

const LineChartRenderer: React.FC<Props> = ({ labels, series }) => {
  const data = toRows(labels, series);

  return (
    <div className="h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} />
          <YAxis tickLine={false} axisLine={false} />
          <Tooltip {...tooltipProps} />
          {series.length > 1 && <Legend iconType="circle" />}
          {series.map((item, index) => (
            <Line
              key={item.name}
              type="monotone"
              dataKey={item.name}
              stroke={PALETTE[index % PALETTE.length]}
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default LineChartRenderer;
