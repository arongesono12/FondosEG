import Image from 'next/image';

import { brandMarkDark, brandMarkLight } from '@/lib/brand';
import { cn } from '@/lib/utils';

interface BrandMarkProps {
  alt?: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  /** Para superficies oscuras en los dos temas: usa siempre el logo claro. */
  onDark?: boolean;
  priority?: boolean;
}

/**
 * Logo de FondosEG según el tema. Se pintan las dos versiones y el CSS muestra
 * la que toca: así no parpadea al hidratar. Al imprimir se usa siempre la de
 * fondo claro, porque el papel es blanco.
 */
export function BrandMark({ alt = '', className, loading, onDark = false, priority = false }: BrandMarkProps) {
  // Sin `preload`: descargaría también la versión oculta.
  const shared = { alt, loading, unoptimized: true, fetchPriority: priority ? 'high' : undefined } as const;

  if (onDark) {
    return <Image {...brandMarkDark} {...shared} alt={alt} className={className} />;
  }

  return (
    <>
      <Image {...brandMarkLight} {...shared} alt={alt} className={cn(className, 'dark:hidden print:block!')} />
      <Image {...brandMarkDark} {...shared} alt={alt} className={cn(className, 'hidden dark:block print:hidden!')} />
    </>
  );
}
