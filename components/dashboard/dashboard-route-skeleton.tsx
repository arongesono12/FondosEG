'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { DashboardSkeleton } from '@/components/dashboard/dashboard-skeleton';
import {
  AgentsSkeleton,
  BalanceSkeleton,
  ComplianceSkeleton,
  DevelopersSkeleton,
  DocumentSkeleton,
  HistorySkeleton,
  ProfileSkeleton,
  ReceiptSkeleton,
  StaffSkeleton,
  StatsSkeleton,
  TransfersSkeleton,
} from '@/components/dashboard/module-skeletons';
import { Shape } from '@/components/dashboard/skeleton-parts';
import { DashboardLogo } from '@/components/layout/dashboard-logo';
import { useAppStore } from '@/lib/store';
import type { User } from '@/types';

type RouteSkeleton = (props: { role?: User['role'] }) => ReactNode;

/** Cada sección del dashboard, con el mismo esqueleto que pinta su página al cargar datos. */
const ROUTE_SKELETONS: Record<string, RouteSkeleton> = {
  dashboard: DashboardSkeleton,
  transfers: TransfersSkeleton,
  balance: BalanceSkeleton,
  agents: AgentsSkeleton,
  history: HistorySkeleton,
  stats: StatsSkeleton,
  staff: StaffSkeleton,
  profile: ProfileSkeleton,
  compliance: ComplianceSkeleton,
  developers: DevelopersSkeleton,
  receipts: ReceiptSkeleton,
  policies: DocumentSkeleton,
  privacy: DocumentSkeleton,
  cookies: DocumentSkeleton,
};

function useRouteSkeleton(): RouteSkeleton | undefined {
  const section = usePathname().split('/')[1] ?? '';
  return Object.hasOwn(ROUTE_SKELETONS, section) ? ROUTE_SKELETONS[section] : undefined;
}

/** Contenido de la página mientras se cambia de sección: la cabecera ya está pintada. */
export function DashboardRouteSkeleton() {
  const role = useAppStore((state) => state.user?.role);
  const Skeleton = useRouteSkeleton() ?? DocumentSkeleton;
  return <Skeleton role={role} />;
}

/**
 * Carga completa de una ruta del dashboard. El layout todavía está comprobando
 * la sesión, así que aquí se dibuja también el marco con su barra superior.
 * Fuera del dashboard devuelve `fallback`.
 */
export function DashboardFrameSkeleton({ fallback }: { fallback: ReactNode }) {
  const Skeleton = useRouteSkeleton();
  if (!Skeleton) return fallback;

  return (
    <div className="dashboard-public-page dashboard-notch-frame main-container font-sans">
      <div className="dashboard-shell relative flex flex-col">
        <div className="dashboard-navbar" aria-hidden="true">
          <div className="dashboard-navbar-row hidden xl:flex">
            <DashboardLogo size="sm" iconClassName="h-9 w-9" labelClassName="text-xl" />
            <div className="dashboard-navbar-center text-white">
              {[1, 2, 3, 4, 5, 6].map((item) => <Shape key={item} className="mx-2 h-3 w-16" />)}
            </div>
            <NavbarActions />
          </div>
          <div className="dashboard-navbar-row flex xl:hidden">
            <DashboardLogo size="sm" iconClassName="h-9 w-9" showLabel={false} />
            <NavbarActions />
          </div>
        </div>
        <main className="dashboard-main @container flex-1 min-h-0 overflow-hidden bg-transparent">
          <div className="mx-auto w-full max-w-360"><Skeleton /></div>
        </main>
      </div>
    </div>
  );
}

function NavbarActions() {
  return (
    <div className="flex items-center gap-1.5">
      {[1, 2, 3, 4].map((item) => <Shape key={item} className="size-8.5 rounded-full" />)}
    </div>
  );
}
