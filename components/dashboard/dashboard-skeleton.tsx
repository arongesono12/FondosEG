import { DashboardCard } from '@/components/dashboard/dashboard-card';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function Shape({ className }: { className: string }) {
  return <Skeleton className={`bg-current/15 motion-reduce:animate-none ${className}`} />;
}

const metricLayouts = ['desk', 'bars', 'trend', 'wallet'] as const;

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

export function DashboardSkeleton({ metricsCount, showHealth, showRanking }: {
  metricsCount: number;
  showHealth: boolean;
  showRanking: boolean;
}) {
  return (
    <div role="status">
      <span className="sr-only">Cargando el dashboard…</span>
      <div className="dashboard-content" aria-hidden="true">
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

          <div className="overview-metrics">
            {metricLayouts.map((layout) => (
              <DashboardCard key={layout} variant="metric" className="overview-metric">
                <div className="overview-metric-label">
                  <Shape className="h-3 w-28" />
                  {layout === 'wallet' && <Shape className="size-7 rounded-full" />}
                </div>
                <div className="overview-metric-value"><Shape className="h-7 w-32 max-w-full" /></div>
                <div className="overview-metric-caption"><Shape className="h-3 w-36 max-w-full" /></div>
                {layout === 'desk' && <div className="overview-desk"><Shape className="h-full w-full rounded-none" /></div>}
                {layout === 'bars' && (
                  <div className="overview-mini-chart flex items-end justify-around gap-2 px-2 pb-3">
                    {['h-1/3', 'h-2/3', 'h-1/2', 'h-4/5', 'h-3/5', 'h-2/5'].map((height) => (
                      <Shape key={height} className={`w-3 rounded-sm ${height}`} />
                    ))}
                  </div>
                )}
                {layout === 'trend' && <div className="overview-mini-chart flex items-end pb-4"><Shape className="h-16 w-full" /></div>}
                {layout === 'wallet' && (
                  <div className="overview-wallets">
                    {[1, 2, 3].map((tile) => <Shape key={tile} className={`rounded-b-none ${tile === 2 ? 'h-27' : 'h-24'}`} />)}
                  </div>
                )}
              </DashboardCard>
            ))}
          </div>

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

          <section className="overview-operations">
            <div className="overview-operations-heading">
              <div className="grid gap-2">
                <Shape className="h-4 w-32 max-w-full" />
                <Shape className="h-2 w-24 max-w-full" />
              </div>
              <div className="overview-operation-tabs">
                {[1, 2, 3].map((tab) => <Shape key={tab} className="h-7 w-14 rounded-full" />)}
              </div>
            </div>
            <div className="overview-operations-body">
              <div className="overview-record-column">
                <div className="overview-transfer-list">
                  {[1, 2, 3, 4].map((row) => (
                    <div key={row} className="overview-transfer">
                      <Shape className="size-8 rounded-full" />
                      <div className="grid min-w-0 gap-2">
                        <Shape className="h-3 w-28 max-w-full" />
                        <Shape className="h-2 w-20 max-w-full" />
                      </div>
                      <Shape className="h-5 w-12 rounded-full" />
                      <Shape className="h-3 w-12" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="overview-transfer-detail gap-4">
                <Shape className="h-3 w-24" />
                <Shape className="h-8 w-44 max-w-full" />
                <Shape className="h-3 w-32" />
                <div className="mt-auto grid grid-cols-2 gap-3">
                  <Shape className="h-16" />
                  <Shape className="h-16" />
                </div>
              </div>
            </div>
          </section>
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
          {showHealth && (
            <div className="dashboard-tray-panels">
              <Card interactive={false} className="dashboard-tray-health min-w-0">
                <CardHeader className="dashboard-tray-panel-header"><Shape className="h-5 w-36" /></CardHeader>
                <CardContent className="dashboard-tray-panel-content grid gap-3">
                  <Shape className="h-20" />
                  <Shape className="h-28" />
                  <div className="grid grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map((tile) => <Shape key={tile} className="h-14" />)}
                  </div>
                </CardContent>
              </Card>
              {showRanking && (
                <Card interactive={false} className="dashboard-tray-ranking min-w-0">
                  <CardHeader className="dashboard-tray-panel-header"><Shape className="h-5 w-40 max-w-full" /></CardHeader>
                  <CardContent className="dashboard-tray-panel-content"><DashboardRankingSkeleton /></CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
