'use client';

import { ClerkFailed, ClerkLoading } from '@clerk/nextjs';

import { Button } from '@/components/ui/button';

export function AuthFormAvailability() {
  return (
    <>
      <ClerkLoading>
        <p role="status" className="pb-4 text-center text-sm text-muted-foreground">
          Cargando el formulario…
        </p>
      </ClerkLoading>
      <ClerkFailed>
        <div className="mb-6 flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-6 text-center">
          <div role="alert" className="flex flex-col gap-2">
            <p className="font-semibold text-foreground">No pudimos cargar el formulario</p>
            <p className="text-sm text-muted-foreground">
              Comprueba tu conexión e inténtalo de nuevo.
            </p>
          </div>
          <Button type="button" variant="brand" onClick={() => window.location.reload()}>
            Reintentar
          </Button>
        </div>
      </ClerkFailed>
    </>
  );
}
