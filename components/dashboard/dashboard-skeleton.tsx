import { MetricCardsSkeleton, RecordPanelSkeleton, Shape, SkeletonPage } from '@/components/dashboard/skeleton-parts';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { isAdminRole } from '@/lib/roles';
import type { User } from '@/types';

/** Indicadores de la bandeja inferior, los mismos que pinta la página para cada rol. */
const CLIENT_TRAY_METRICS = 3;
const NETWORK_TRAY_METRICS = 5;

export function DashboardRankingSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Cargando el ranking de gestores…</span>
      <div aria-hidden="true" className="grid gap-3">
        {[1, 2, 3].map((row) => (
          <div key={row} className="dashboard-tray-rank flex items-center gap-3 rounded-3xl border border-border/10 p-4">
            <Shape className="size-10 shrink-0" />
            <div className="grid min-w-0 flex-1 gap-2">
              <Shape className="h-3 w-24 max-w-full" />
              <Shape className="h-2 w-16 max-w-full" />
            </div>
            <Shape className="h-3 w-16 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton({ role }: { role?: User['role'] }) {
  const isClient = role === 'cliente';
  const metricsCount = isClient ? CLIENT_TRAY_METRICS : NETWORK_TRAY_METRICS;

  return (
    <SkeletonPage label="Cargando el dashboard…" className="dashboard-content">
      <div className="overview">
        <div className="overview-heading">
          <div className="overview-title-group min-w-0">
            <Shape className="size-10 shrink-0 rounded-full" />
            <div className="grid min-w-0 gap-2">
              <Shape className="h-7 w-36 max-w-full" />
              <Shape className="h-3 w-60 max-w-full" />
            </div>
          </div>
          <div className="overview-heading-actions">
            <Shape className="size-10 shrink-0 rounded-full" />
            <Shape className="h-10 w-32 max-w-full rounded-full" />
          </div>
        </div>

        <MetricCardsSkeleton trend={isClient ? 'rate' : 'line'} />

        <div className="overview-filters">
          <div className="overview-filter-label"><Shape className="h-3 w-16 rounded-full" /></div>
          {[
            ['city', 'overview-select'],
            ['state', 'overview-select'],
            ['from', 'overview-date'],
            ['to', 'overview-date'],
            ['search', 'overview-search'],
          ].map(([control, className]) => (
            <div key={control} className={className}><Shape className="h-3 w-20 max-w-full" /></div>
          ))}
        </div>

        <RecordPanelSkeleton corner="link" tileAction />
      </div>

      <div className="dashboard-tray">
        <div className="dashboard-tray-metrics">
          {Array.from({ length: metricsCount }, (_, index) => (
            <Card key={index} interactive={false} className="dashboard-compact-metric dashboard-tray-metric min-w-0">
              <CardContent className="dashboard-metric-content grid gap-3">
                <Shape className="h-3 w-24 max-w-full" />
                <Shape className="h-6 w-20 max-w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
        {!isClient && (
          <div className="dashboard-tray-panels">
            <Card interactive={false} className="dashboard-tray-health min-w-0">
              <CardHeader className="dashboard-tray-panel-header"><Shape className="h-5 w-36" /></CardHeader>
              <CardContent className="dashboard-tray-panel-content grid gap-3">
                <Shape className="h-25 rounded-3xl" />
                <Shape className="h-30 rounded-3xl" />
                <div className="grid gap-3 @xl:grid-cols-2">
                  {[1, 2, 3, 4].map((tile) => <Shape key={tile} className="h-21 rounded-3xl" />)}
                </div>
              </CardContent>
            </Card>
            {isAdminRole(role) && (
              <Card interactive={false} className="dashboard-tray-ranking min-w-0">
                <CardHeader className="dashboard-tray-panel-header"><Shape className="h-5 w-40 max-w-full" /></CardHeader>
                <CardContent className="dashboard-tray-panel-content"><DashboardRankingSkeleton /></CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </SkeletonPage>
  );
}
