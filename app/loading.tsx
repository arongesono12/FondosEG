import { DashboardFrameSkeleton } from '@/components/dashboard/dashboard-route-skeleton';
import { PageShellSkeleton } from '@/components/skeletons/app-skeletons';

export default function Loading() {
  return (
    <DashboardFrameSkeleton
      fallback={(
        <main className="min-h-screen bg-background p-4 text-foreground md:p-8">
          <PageShellSkeleton />
        </main>
      )}
    />
  );
}
