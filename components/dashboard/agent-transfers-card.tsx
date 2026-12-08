'use client';

import { TrendingDown, TrendingUp } from 'lucide-react';

import { DashboardCard } from '@/components/dashboard/dashboard-card';
import { MetricChartEmpty } from '@/components/dashboard/module-metric-card';
import { MetricLineChart } from '@/components/dashboard/metric-line-chart';
import { dailySeries } from '@/lib/dashboard-series';
import type { DailyTransferStats } from '@/types';

const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const trendFormat = new Intl.NumberFormat('es', { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' });

export function AgentTransfersCard({ dailyStats, onOpen }: {
  dailyStats: DailyTransferStats[];
  onOpen: () => void;
}) {
  const recent = dailyStats.slice(-7);
  const points = dailySeries(recent, (day) => day.transfer_count);
  const previousTotal = dailyStats.slice(-14, -7).reduce((total, day) => total + day.transfer_count, 0);
  const recentTotal = points.reduce((total, day) => total + day.value, 0);
  const change = dailyStats.length >= 14 && previousTotal > 0 ? (recentTotal - previousTotal) / previousTotal : null;
  const TrendIcon = change !== null && change < 0 ? TrendingDown : TrendingUp;
  const period = recent.length
    ? dateFormat.formatRange(new Date(recent[0].date), new Date(recent[recent.length - 1].date))
    : 'Últimos 7 días';

  return (
    <DashboardCard asChild variant="metric">
      <article className="overview-metric agent-transfers-card">
        <div className="agent-transfers-heading">
          <h2>
            <button type="button" onClick={onOpen} aria-label="Ver envíos de gestores">
              Envíos de gestores
            </button>
          </h2>
          {change !== null && (
            <span
              className="agent-transfers-change"
              data-trend={change < 0 ? 'down' : change > 0 ? 'up' : 'flat'}
              aria-label={`Variación frente a los siete días anteriores: ${trendFormat.format(change)}`}
            >
              {change !== 0 && <TrendIcon aria-hidden="true" />}
              {trendFormat.format(change)}
            </span>
          )}
        </div>
        <p className="agent-transfers-period">{period}</p>

        {points.length ? (
          <MetricLineChart data={points} label="Envíos" />
        ) : <MetricChartEmpty message="Sin datos de envíos todavía" />}
      </article>
    </DashboardCard>
  );
}
