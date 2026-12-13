import type { ReactNode } from 'react';
import { DashboardCard } from '@/components/dashboard/dashboard-card';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/*
 * Piezas de carga del dashboard. Usan las mismas clases que los componentes
 * reales (`MetricCard`, `RecordPanel`…) para heredar sus medidas y sus cortes
 * responsive: si cambia el CSS de la tarjeta, cambia también su esqueleto.
 */

/** Hueco gris que toma el color del texto: sirve igual sobre claro que sobre tinta. */
export function Shape({ className }: { className?: string }) {
  return <Skeleton className={cn('bg-current/15 motion-reduce:animate-none', className)} />;
}

/** Envoltorio accesible: anuncia la carga y oculta el dibujo a los lectores de pantalla. */
export function SkeletonPage({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div className={cn('pointer-events-none', className)} aria-hidden="true">{children}</div>
    </div>
  );
}

/** Visual de la tercera tarjeta, la única que cambia de un módulo a otro. */
export type MetricTrend = 'line' | 'area' | 'rate';

const BAR_HEIGHTS = ['h-1/3', 'h-2/3', 'h-1/2', 'h-4/5', 'h-3/5', 'h-2/5', 'h-3/4'];

function MetricShell({ className, action, children }: { className?: string; action?: boolean; children: ReactNode }) {
  return (
    <DashboardCard variant="metric" className={cn('overview-metric', className)}>
      <div className="overview-metric-label">
        <Shape className="h-3 w-28 max-w-full" />
        {action && <Shape className="size-7 shrink-0 rounded-full" />}
      </div>
      <div className="overview-metric-value"><Shape className="h-7 w-32 max-w-full" /></div>
      <div className="overview-metric-caption"><Shape className="my-0.5 h-3 w-36 max-w-full" /></div>
      {children}
    </DashboardCard>
  );
}

/** Las cuatro tarjetas de indicadores: escritorio, barras, tendencia y mosaicos. */
export function MetricCardsSkeleton({ trend = 'line' }: { trend?: MetricTrend }) {
  return (
    <div className="overview">
      <div className="overview-metrics">
        <MetricShell className="overview-metric-desk">
          <div className="overview-desk"><Shape className="h-full w-full rounded-none" /></div>
        </MetricShell>
        <MetricShell>
          <div className="overview-mini-chart flex items-end justify-around gap-2 px-2 pb-5">
            {BAR_HEIGHTS.map((height) => <Shape key={height} className={cn('w-4 rounded-sm', height)} />)}
          </div>
        </MetricShell>
        <MetricShell>
          {trend === 'rate' && (
            <>
              <div className="overview-rate" />
              <Shape className="mt-3 h-3 w-40 max-w-full" />
            </>
          )}
          {trend === 'area' && <div className="overview-mini-chart flex items-end px-1 pb-7"><Shape className="h-12 w-full rounded-lg" /></div>}
          {trend === 'line' && (
            <div className="agent-transfers-chart flex flex-col justify-end gap-3 pb-2">
              <Shape className="h-16 w-full rounded-lg" />
              <div className="flex justify-between"><Shape className="h-2 w-10" /><Shape className="h-2 w-10" /></div>
            </div>
          )}
        </MetricShell>
        <MetricShell className="overview-balance" action>
          <div className="overview-wallets">
            {['left', 'featured', 'right'].map((tile) => (
              <Shape key={tile} className={cn('rounded-t-xl rounded-b-none', tile === 'featured' ? 'h-27' : 'h-24')} />
            ))}
          </div>
        </MetricShell>
      </div>
    </div>
  );
}

interface RecordPanelSkeletonProps {
  rows?: number;
  /** Número de pestañas; 0 para los paneles que no las llevan. */
  tabs?: number;
  corner?: 'link' | 'search' | 'filters';
  tiles?: number;
  /** Mosaico punteado con la acción principal. */
  tileAction?: boolean;
  footerAction?: boolean;
}

/** Tarjeta oscura de registros: pestañas, lista a la izquierda y detalle a la derecha. */
export function RecordPanelSkeleton({ rows = 5, tabs = 3, corner, tiles = 3, tileAction = false, footerAction = true }: RecordPanelSkeletonProps) {
  return (
    <div className="overview">
      <div className="overview-operations">
        <div className="overview-operations-heading">
          <div className="grid gap-2">
            <Shape className="h-3.5 w-36 max-w-full" />
            <Shape className="h-2.5 w-28 max-w-full" />
          </div>
          {tabs > 0 && (
            // Las pestañas van sobre el fondo de la página, no sobre la tinta.
            <div className="overview-operation-tabs text-foreground">
              {Array.from({ length: tabs }, (_, index) => <Shape key={index} className="h-9 w-22 shrink-0 rounded-full max-md:w-auto max-md:min-w-20 max-md:flex-1" />)}
            </div>
          )}
          {corner && (
            <div className="overview-operations-corner" data-row={corner === 'filters' ? 'laptop' : corner === 'search' ? 'phone' : undefined}>
              <Shape className={cn('h-10 rounded-full', corner === 'link' ? 'w-16' : 'w-10')} />
              {corner === 'filters' && <Shape className="h-10 w-32 rounded-full" />}
            </div>
          )}
        </div>
        <div className="overview-operations-body">
          <div className="overview-record-column">
            <div className="overview-transfer-list">
              {Array.from({ length: rows }, (_, index) => (
                <div key={index} className={cn('overview-transfer', index === 0 && 'is-selected')}>
                  <Shape className="size-8 rounded-full max-[480px]:col-start-1 max-[480px]:row-span-2 max-[480px]:row-start-1" />
                  <div className="overview-transfer-identity grid gap-2 max-[480px]:col-start-2 max-[480px]:row-span-2 max-[480px]:row-start-1">
                    <Shape className="h-3 w-28 max-w-full" />
                    <Shape className="h-2.5 w-20 max-w-full" />
                  </div>
                  <div className="overview-transfer-state p-0! bg-transparent!"><Shape className="h-5 w-16 rounded-full" /></div>
                  <div className="overview-transfer-amount"><Shape className="h-3 w-14" /></div>
                </div>
              ))}
            </div>
          </div>
          <div className="overview-transfer-detail">
            <div className="overview-detail-heading">
              {['code', 'first', 'second'].map((column) => (
                <div key={column}>
                  <Shape className="mb-3.5 h-2.5 w-24 max-w-full" />
                  <Shape className={cn('max-w-full', column === 'code' ? 'h-6 w-40' : 'h-3.5 w-28')} />
                  {column !== 'code' && <Shape className="mt-2 h-2.5 w-20 max-w-full" />}
                </div>
              ))}
            </div>
            <div className="overview-detail-tiles">
              {Array.from({ length: tiles }, (_, index) => (
                <div key={index}>
                  <Shape className="h-4 w-20 max-w-full" />
                  <Shape className="h-2.5 w-16 max-w-full" />
                </div>
              ))}
              {tileAction && <span className="overview-add-transfer"><Shape className="h-2.5 w-14" /></span>}
            </div>
            <div className="overview-detail-footer">
              {[1, 2, 3].map((item) => (
                <div key={item}>
                  <Shape className="mb-2 h-2.5 w-14 max-w-full" />
                  <Shape className="h-3.5 w-20 max-w-full" />
                </div>
              ))}
              {footerAction && <div className="overview-detail-actions"><Shape className="h-9 w-32 rounded-full" /></div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Cabecera en tarjeta: etiqueta, título y descripción. */
export function HeroSkeleton({ children }: { children?: ReactNode }) {
  return (
    <div className="app-card p-6 @2xl:p-8">
      <div className="flex flex-col gap-5 @4xl:flex-row @4xl:items-end @4xl:justify-between">
        <div className="min-w-0 flex-1">
          <Shape className="h-6.5 w-48 max-w-full rounded-full" />
          <Shape className="mt-4 h-9 w-xl max-w-full rounded-xl md:h-10" />
          <div className="mt-3 grid h-12 max-w-2xl content-evenly">
            <Shape className="h-3 w-full" />
            <Shape className="h-3 w-2/3" />
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Cabecera sin tarjeta: título, descripción y, si la hay, la acción de la página. */
export function PageTitleSkeleton({ children }: { children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 @xl:flex-row @xl:items-center @xl:justify-between">
      <div className="min-w-0 flex-1">
        <Shape className="h-9 w-56 max-w-full rounded-xl" />
        <Shape className="mt-2 h-3.5 w-80 max-w-full" />
      </div>
      {children}
    </div>
  );
}

export function InsetSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('dashboard-inset rounded-3xl border border-border/10 bg-background/70 p-4', className)}>
      <Shape className="h-3 w-24 max-w-full" />
      <Shape className="mt-3 h-7 w-28 max-w-full" />
    </div>
  );
}

/** Tarjeta de lectura: título y párrafos. */
export function TextCardSkeleton({ lines = 6 }: { lines?: number }) {
  return (
    <Card interactive={false}>
      <CardHeader><Shape className="h-5 w-52 max-w-full" /></CardHeader>
      <CardContent className="space-y-3">
        {Array.from({ length: lines }, (_, index) => <Shape key={index} className={cn('h-3', index % 2 ? 'w-3/5' : 'w-full')} />)}
      </CardContent>
    </Card>
  );
}
