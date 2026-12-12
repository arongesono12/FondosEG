import Image from 'next/image';

import { BrandMark } from './brand-mark';
import { brandMarkColor } from '@/lib/brand';
import { cn } from '@/lib/utils';

type DashboardLogoSize = 'sm' | 'md' | 'lg' | 'xl';

interface DashboardLogoProps {
  className?: string;
  iconClassName?: string;
  labelClassName?: string;
  /** Superficie oscura en los dos temas: fuerza el logo claro. */
  onDark?: boolean;
  priority?: boolean;
  showLabel?: boolean;
  size?: DashboardLogoSize;
}

const iconSizeClasses: Record<DashboardLogoSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-12 w-12',
  lg: 'h-14 w-14',
  xl: 'h-16 w-16',
};

const labelSizeClasses: Record<DashboardLogoSize, string> = {
  sm: 'text-xl',
  md: 'text-2xl',
  lg: 'text-3xl',
  xl: 'text-5xl',
};

export function DashboardLogo({
  className,
  iconClassName,
  labelClassName,
  onDark = false,
  priority = false,
  showLabel = true,
  size = 'md',
}: DashboardLogoProps) {
  return (
    <div className={cn('group/logo flex items-center gap-2', className)}>
      <div className={cn('relative flex items-center justify-center', iconSizeClasses[size], iconClassName)}>
        <div className="relative w-full h-full">
          <BrandMark
            alt={showLabel ? "" : "FondosEG"}
            onDark={onDark}
            priority={priority}
            className="object-contain w-full h-full transition-opacity duration-200 ease-out group-hover/logo:opacity-0"
          />
          {/* Al pasar el ratón, el logo recupera sus colores. */}
          <Image
            {...brandMarkColor}
            alt=""
            aria-hidden="true"
            unoptimized
            className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-200 ease-out group-hover/logo:opacity-100 print:hidden"
          />
        </div>
      </div>

      {showLabel && (
        <span
          className={cn(
            // Mismo color que el texto que lo rodea (negro sobre claro, blanco
            // sobre tinta) y peso 800 para que el nombre tenga cuerpo.
            'font-extrabold tracking-tighter text-current leading-none transition-all duration-300',
            labelSizeClasses[size],
            labelClassName
          )}
        >
          FondosEG
        </span>
      )}
    </div>
  );
}
