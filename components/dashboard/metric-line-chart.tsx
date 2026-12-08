'use client';

import { useId } from 'react';
import { CartesianGrid, Line, LineChart, XAxis } from 'recharts';
import { MetricChartEmpty } from '@/components/dashboard/module-metric-card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { MetricPoint } from '@/lib/dashboard-series';

const countFormat = new Intl.NumberFormat('es');

export function MetricLineChart({ data, label, format = countFormat.format }: {
  data: MetricPoint[];
  label: string;
  format?: (value: number) => string;
}) {
  const gradientId = `metric-line-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const chartConfig = { value: { label, color: 'var(--chart-1)' } };
  if (!data.length) return <MetricChartEmpty message="Sin datos para mostrar" />;

  return (
    <ChartContainer config={chartConfig} className="agent-transfers-chart aspect-auto">
      <LineChart accessibilityLayer data={data} margin={{ top: 8, right: 9, bottom: 0, left: 9 }}>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--marketing-ink-accent)" />
            <stop offset="56%" stopColor="var(--chart-1)" />
            <stop offset="100%" stopColor="var(--primary)" />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--muted-foreground)" strokeOpacity={0.18} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={9} tick={{ fontSize: 10 }} interval="preserveStartEnd" />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel hideIndicator className="agent-transfers-tooltip" formatter={(value) => (
            <div className="flex items-center gap-4">
              <span className="text-muted-foreground">{label}</span>
              <strong className="tabular-nums">{format(Number(value))}</strong>
            </div>
          )} />}
        />
        <Line dataKey="value" type="monotone" stroke={`url(#${gradientId})`} strokeWidth={2.5} dot={data.length === 1 ? { r: 3, fill: "var(--primary)" } : false}
          activeDot={{ r: 4, fill: `url(#${gradientId})`, stroke: 'none' }} isAnimationActive={false} />
      </LineChart>
    </ChartContainer>
  );
}
