import { ErrorScreen } from './error-screen';

interface ServiceUnavailableScreenProps {
  retryHref?: string;
  title?: string;
  description?: string;
}

export function ServiceUnavailableScreen({
  retryHref = '/',
  title = 'Servicio temporalmente no disponible',
  description = 'No pudimos conectar con Supabase en este momento. Revisa la red del servidor o intenta nuevamente en unos segundos.',
}: ServiceUnavailableScreenProps) {
  return (
    <ErrorScreen
      badge="503"
      title={title}
      description={description}
      actions={[
        { href: retryHref, label: 'Reintentar' },
        ...(retryHref === '/login' ? [] : [{ href: '/login', label: 'Iniciar sesión', variant: 'outline' as const }]),
      ]}
    />
  );
}
