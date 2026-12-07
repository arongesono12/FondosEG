import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { DashboardLogo } from './dashboard-logo';

const defaultArtwork = {
  '401': 'sesion',
  '403': 'permisos',
  '404': 'pagina',
  '500': 'servidor',
  '503': 'conexion',
} as const;

interface ErrorScreenAction {
  href: string;
  label: string;
  variant?: 'primary' | 'outline';
}

interface ErrorScreenProps {
  title: string;
  description: string;
  badge: keyof typeof defaultArtwork;
  artwork?: 'panel' | 'vinculo' | 'pago';
  actions?: ErrorScreenAction[];
  recovery?: ReactNode;
  showBrand?: boolean;
}

export function ErrorScreen({
  title,
  description,
  badge,
  artwork,
  actions,
  recovery,
  showBrand = true,
}: ErrorScreenProps) {
  const illustration = artwork ?? defaultArtwork[badge];

  return (
    <section
      className="product-error"
      style={{ '--error-artwork': `url("/images/errors/${illustration}.webp")` } as CSSProperties}
    >
      <div className="product-error-layout">
        <div className="product-error-copy">
          {showBrand && (
            <Link className="product-error-brand" href="/" aria-label="FondosEG · Inicio">
              <DashboardLogo size="sm" labelClassName="product-error-brand-label" />
            </Link>
          )}
          <p className="product-error-code">Error {badge}</p>
          <h1>{title}</h1>
          <p className="product-error-description">{description}</p>
          {(actions?.length || recovery) && (
            <div className="product-error-actions">
              {recovery}
              {actions?.map(({ href, label, variant }) => (
                <Button asChild key={href} size="lg" variant={variant === 'outline' ? 'outline' : 'brand'}>
                  <Link href={href} data-error-secondary={variant === 'outline' || undefined}>{label}</Link>
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
