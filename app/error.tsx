'use client';

import { useEffect } from 'react';

import { ErrorScreen } from '@/components/layout/error-screen';
import { Button } from '@/components/ui/button';

export default function RootError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error('Root error boundary:', error);
  }, [error]);

  return (
    <ErrorScreen
      badge="500"
      title="Algo salió mal"
      description="Se produjo un error inesperado en la aplicación. Intenta cargar esta página de nuevo."
      recovery={<Button type="button" size="lg" variant="brand" onClick={retry}>Reintentar</Button>}
    />
  );
}
