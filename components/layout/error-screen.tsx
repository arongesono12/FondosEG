import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';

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
    <section className="product-error">
      <div className="product-error-layout">
        <div className="product-error-copy">
          {showBrand && (
            <Link className="product-error-brand" href="/" aria-label="FondosEG · Inicio">
              <DashboardLogo size="sm" />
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
                  <Link href={href}>{label}</Link>
                </Button>
              ))}
            </div>
          )}
        </div>
        <div className="product-error-card" aria-hidden="true">
          <Image
            src={`/images/errors/${illustration}.webp`}
            alt=""
            width={960}
            height={720}
            sizes="(max-width: 760px) 90vw, 480px"
            loading="eager"
          />
        </div>
      </div>
    </section>
  );
}
