import { ErrorScreen } from '@/components/layout/error-screen';
import { PublicMarketingLayout } from '@/components/marketing/landing-page';

export default function NotFound() {
  return (
    <PublicMarketingLayout>
      <ErrorScreen
        badge="404"
        showBrand={false}
        title="Página no encontrada"
        description="La página que buscas no existe o cambió de dirección. Revisa el enlace o vuelve al inicio."
        actions={[
          { href: '/', label: 'Volver al inicio' },
          { href: '/landing/soporte', label: 'Ver opciones de soporte', variant: 'outline' },
        ]}
      />
    </PublicMarketingLayout>
  );
}
