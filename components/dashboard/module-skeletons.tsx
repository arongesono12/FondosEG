import {
  HeroSkeleton,
  InsetSkeleton,
  MetricCardsSkeleton,
  PageTitleSkeleton,
  RecordPanelSkeleton,
  Shape,
  SkeletonPage,
  TextCardSkeleton,
} from '@/components/dashboard/skeleton-parts';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { isAdminRole } from '@/lib/roles';
import type { User } from '@/types';

/** El rol decide qué bloques tiene la página; sin él se pinta la versión común. */
interface RoleProps {
  role?: User['role'];
}

export function TransfersSkeleton({ role }: RoleProps) {
  const isClient = role === 'cliente';
  return (
    <SkeletonPage label="Cargando los envíos…" className="space-y-6">
      <PageTitleSkeleton />
      <MetricCardsSkeleton trend={isClient ? 'rate' : 'line'} />
      <RecordPanelSkeleton corner="link" tileAction={isClient || role === 'gestor'} />
    </SkeletonPage>
  );
}

export function BalanceSkeleton({ role }: RoleProps) {
  const isClient = role === 'cliente';
  return (
    <SkeletonPage label="Cargando la billetera…" className="space-y-8">
      <HeroSkeleton />
      <MetricCardsSkeleton trend={isClient ? 'rate' : role === 'gestor' ? 'area' : 'line'} />
      {isClient ? (
        <>
          <RecordPanelSkeleton tabs={0} rows={2} tileAction footerAction={false} />
          <RecordPanelSkeleton corner="search" tileAction />
          <RecordPanelSkeleton corner="link" tileAction />
        </>
      ) : (
        <RecordPanelSkeleton tileAction={isAdminRole(role)} footerAction={false} />
      )}
    </SkeletonPage>
  );
}

export function AgentsSkeleton() {
  return (
    <SkeletonPage label="Cargando los gestores…" className="space-y-6">
      <PageTitleSkeleton><Shape className="h-10 w-full shrink-0 rounded-full sm:w-36" /></PageTitleSkeleton>
      <MetricCardsSkeleton />
      <RecordPanelSkeleton corner="search" tileAction />
    </SkeletonPage>
  );
}

export function HistorySkeleton() {
  return (
    <SkeletonPage label="Cargando el historial…" className="space-y-8">
      <HeroSkeleton><Shape className="h-10 w-full shrink-0 @4xl:w-48" /></HeroSkeleton>
      <MetricCardsSkeleton />
      <RecordPanelSkeleton tabs={4} corner="filters" tileAction footerAction={false} />
    </SkeletonPage>
  );
}

export function StatsSkeleton({ role }: RoleProps) {
  // El cliente sólo ve un aviso: no tiene analítica avanzada.
  if (role === 'cliente') {
    return <SkeletonPage label="Cargando las estadísticas…"><HeroSkeleton /></SkeletonPage>;
  }
  const isAdmin = isAdminRole(role);

  return (
    <SkeletonPage label="Cargando las estadísticas…" className="space-y-8">
      <HeroSkeleton>
        <div className="grid shrink-0 gap-3 @xl:grid-cols-2">
          <InsetSkeleton className="rounded-2xl py-3" />
          <InsetSkeleton className="rounded-2xl py-3" />
        </div>
      </HeroSkeleton>
      <MetricCardsSkeleton />
      <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.95fr)]">
        <ActivityChartSkeleton />
        <ShareChartSkeleton />
      </div>
      <Card interactive={false} className="min-w-0">
        <CardHeader className="border-b border-border/5 pb-5"><Shape className="h-6 w-44 max-w-full" /></CardHeader>
        <CardContent className="space-y-4 p-6">
          <InsetSkeleton className="p-5" />
          <div className="grid gap-3 @xl:grid-cols-2 @4xl:grid-cols-4">
            {[1, 2, 3, 4].map((item) => <InsetSkeleton key={item} />)}
          </div>
          <Shape className="h-10 w-full" />
        </CardContent>
      </Card>
      {isAdmin
        ? <RecordPanelSkeleton tabs={0} tiles={4} footerAction={false} />
        : <RecordPanelSkeleton corner="link" tileAction />}
      {isAdmin && <RecordPanelSkeleton tabs={0} rows={4} tiles={4} footerAction={false} />}
    </SkeletonPage>
  );
}

function ActivityChartSkeleton() {
  return (
    <Card interactive={false} className="@container flex min-w-0 flex-col">
      <CardHeader className="flex-col items-stretch gap-0! border-b p-0! @3xl:flex-row">
        <div className="flex flex-1 flex-col justify-center gap-2.5 px-6 py-5">
          <Shape className="h-5 w-56 max-w-full" />
          <Shape className="h-3 w-64 max-w-full" />
        </div>
        <div className="grid grid-cols-2 border-t border-border @3xl:border-t-0">
          {['amount', 'count'].map((series) => (
            <div key={series} className="grid content-center gap-2 border-border px-4 py-4 even:border-l @xl:px-6 @3xl:border-l">
              <Shape className="h-3 w-16" />
              <Shape className="h-6 w-28 max-w-full" />
            </div>
          ))}
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-5 p-6">
        <div className="flex min-h-62.5 flex-1 items-end justify-between gap-2">
          {['h-24', 'h-36', 'h-16', 'h-44', 'h-32', 'h-52', 'h-28', 'h-40', 'h-20', 'h-48'].map((height) => (
            <Shape key={height} className={`w-5 rounded-sm ${height}`} />
          ))}
        </div>
        <div className="grid gap-4 @2xl:grid-cols-3">
          {[1, 2, 3].map((item) => <InsetSkeleton key={item} />)}
        </div>
      </CardContent>
    </Card>
  );
}

function ShareChartSkeleton() {
  return (
    <Card interactive={false} className="flex min-w-0 flex-col">
      <CardHeader className="items-center gap-2.5 pb-0">
        <Shape className="h-5 w-44 max-w-full" />
        <Shape className="h-3 w-52 max-w-full" />
      </CardHeader>
      <CardContent className="pb-0">
        <div className="mx-auto grid aspect-square max-h-62.5 place-items-center">
          {/* Anillo: el borde hace de pista y el centro queda vacío. */}
          <div className="size-47 animate-pulse rounded-full border-[1.5rem] border-current/15 motion-reduce:animate-none" />
        </div>
      </CardContent>
      <CardContent className="space-y-3">
        <Shape className="mx-auto h-3.5 w-64 max-w-full" />
        {[1, 2, 3].map((row) => (
          <div key={row} className="dashboard-inset flex items-center justify-between gap-3 rounded-2xl border border-border/10 bg-background/70 px-4 py-3">
            <div className="grid gap-2"><Shape className="h-3.5 w-28" /><Shape className="h-2.5 w-20" /></div>
            <Shape className="h-3.5 w-16" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function StaffSkeleton() {
  return (
    <SkeletonPage label="Cargando la administración…" className="space-y-8">
      <PageTitleSkeleton><Shape className="h-10 w-full shrink-0 @2xl:w-52" /></PageTitleSkeleton>
      <MetricCardsSkeleton />
      <RecordPanelSkeleton rows={3} />
      <RecordPanelSkeleton corner="search" />
      <RecordPanelSkeleton tabs={0} footerAction={false} />
    </SkeletonPage>
  );
}

export function ProfileSkeleton({ role }: RoleProps) {
  return (
    <SkeletonPage label="Cargando tu perfil…" className="space-y-6">
      <PageTitleSkeleton />
      <RecordPanelSkeleton rows={3} tabs={0} tileAction />
      {role === 'cliente' && (
        <>
          <TextCardSkeleton lines={4} />
          <TextCardSkeleton lines={2} />
        </>
      )}
    </SkeletonPage>
  );
}

export function ComplianceSkeleton() {
  return (
    <SkeletonPage label="Cargando cumplimiento…" className="space-y-8">
      <HeroSkeleton><Shape className="h-11 w-full shrink-0 rounded-xl @4xl:w-56" /></HeroSkeleton>
      <div className="grid gap-4 md:grid-cols-2">
        {[1, 2, 3, 4].map((control) => (
          <Card key={control} interactive={false}>
            <CardContent className="flex gap-4 p-5">
              <Shape className="size-11 shrink-0" />
              <div className="grid flex-1 content-start gap-3">
                <Shape className="h-4 w-40 max-w-full" />
                <Shape className="h-3 w-full" />
                <Shape className="h-3 w-3/4" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <TextCardSkeleton />
    </SkeletonPage>
  );
}

/** Políticas, privacidad y cookies. */
export function DocumentSkeleton() {
  return (
    <SkeletonPage label="Cargando la página…" className="space-y-8">
      <HeroSkeleton />
      {[1, 2, 3].map((card) => <TextCardSkeleton key={card} />)}
    </SkeletonPage>
  );
}

export function ReceiptSkeleton() {
  return (
    <SkeletonPage label="Cargando el comprobante…" className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Shape className="h-10 w-44 rounded-xl" />
        <Shape className="h-10 w-32 rounded-xl" />
      </div>
      <div className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-card shadow-2xl shadow-black/10 ring-1 ring-primary/10">
        <div className="flex items-start justify-between gap-4 border-b border-border/10 bg-background p-4 md:p-5">
          <div>
            <Shape className="h-6 w-44 rounded-full" />
            <div className="mt-3 flex items-center gap-3">
              <Shape className="size-11" />
              <div className="grid gap-2"><Shape className="h-6 w-32" /><Shape className="h-2.5 w-40" /></div>
            </div>
          </div>
          <Shape className="size-13" />
        </div>
        <div className="p-6 md:p-8">
          <div className="mb-6 grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
            <Shape className="h-34 rounded-3xl" />
            <Shape className="h-34 rounded-3xl" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 8 }, (_, index) => <Shape key={index} className="h-18" />)}
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}

/** Lista de aplicaciones y ficha de la seleccionada. */
export function ApplicationsSkeleton() {
  return (
    <SkeletonPage label="Cargando las aplicaciones…" className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Shape className="h-3.5 w-24" />
          <Shape className="h-8 w-20 rounded-full" />
        </div>
        <div className="space-y-1.5">
          {[1, 2, 3].map((row) => (
            <div key={row} className="dashboard-inset flex items-center gap-3 rounded-2xl border border-border bg-background px-3 py-2.5">
              <Shape className="size-9 shrink-0 rounded-xl" />
              <div className="grid flex-1 gap-2"><Shape className="h-3.5 w-28" /><Shape className="h-2.5 w-20" /></div>
            </div>
          ))}
        </div>
      </div>
      <div className="app-card space-y-7 p-5 md:p-6">
        <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <Shape className="size-14 shrink-0" />
            <div className="grid gap-2.5"><Shape className="h-6 w-40" /><Shape className="h-3 w-56 max-w-full" /></div>
          </div>
          <Shape className="h-10 w-40 rounded-full" />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((item) => <div key={item} className="grid gap-2"><Shape className="h-2.5 w-24 max-w-full" /><Shape className="h-4 w-16" /></div>)}
        </div>
        {['credentials', 'webhooks', 'activity'].map((section) => (
          <div key={section} className="space-y-3">
            <Shape className="h-3.5 w-32" />
            <div className="dashboard-inset divide-y divide-border rounded-xl border border-border">
              {[1, 2].map((row) => (
                <div key={row} className="flex items-center gap-3 px-3 py-3.5">
                  <Shape className="h-5 w-16 shrink-0 rounded-full" />
                  <Shape className="h-3 w-48 max-w-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}

export function DevelopersSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between" aria-hidden="true">
        <div>
          <Shape className="h-8 w-72 max-w-full rounded-xl" />
          <Shape className="mt-2 h-3.5 w-112 max-w-full" />
        </div>
        <Shape className="h-10.5 w-60 rounded-xl" />
      </div>
      <ApplicationsSkeleton />
    </div>
  );
}
