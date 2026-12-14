import React from 'react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PIE_COLORS, tooltipProps } from './palette';

type Props = { labels: Array<string | number>; values: Array<number>; variant?: string };

const PieChartRenderer: React.FC<Props> = ({ labels, values }) => {
  const data = labels.map((label, index) => ({ name: String(label), value: Number(values[index] ?? 0) }));

  return (
    <div className="h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="46%"
            innerRadius={62}
            outerRadius={104}
            paddingAngle={2}
            stroke="rgb(var(--surface))"
            strokeWidth={3}
          >
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip {...tooltipProps} />
          <Legend iconType="circle" />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PieChartRenderer;
