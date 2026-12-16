'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface TrendPoint {
  label: string;
  value: number;
}

const axisTick = { fill: 'var(--muted-foreground)', fontSize: 12 };
const tooltipStyle = {
  background: 'var(--popover)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  color: 'var(--popover-foreground)',
  fontSize: 12,
};

export function TrendChart({
  data,
  label,
  unit,
  variant = 'area',
  emptyText,
}: {
  data: TrendPoint[];
  label: string;
  unit: string;
  variant?: 'area' | 'bar';
  emptyText: string;
}) {
  if (data.length < 2) {
    return (
      <p className="text-muted-foreground py-10 text-center text-sm">
        {emptyText}
      </p>
    );
  }

  const series = { name: label, unit };
  return (
    <div
      role="img"
      aria-label={`${label}: ${data.map((point) => `${point.label} ${point.value} ${unit}`).join(', ')}`}
      className="h-56 w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        {variant === 'bar' ? (
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          >
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={axisTick}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => [`${value} ${series.unit}`, series.name]}
            />
            <Bar dataKey="value" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
          </BarChart>
        ) : (
          <AreaChart
            data={data}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          >
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={axisTick}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={40}
              domain={['dataMin - 1', 'dataMax + 1']}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => [`${value} ${series.unit}`, series.name]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="var(--chart-1)"
              fill="var(--chart-1)"
              fillOpacity={0.15}
              strokeWidth={2}
            />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
