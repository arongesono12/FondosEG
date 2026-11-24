'use client';

import { Slot, Slottable } from '@radix-ui/react-slot';
import { useEffect, useRef, type ComponentProps, type PointerEvent } from 'react';

import { cn } from '@/lib/utils';

/*
 * Efectos de luz para las tarjetas públicas, adaptados de 21st.dev
 * («Spotlight» de kevingirelli y «Border Beam» de gooseui). Sólo añaden capas
 * decorativas: la tarjeta conserva su tinta, borde, radio y tipografía. Los
 * estilos viven en marketing-cards.css (`.spotlight*`, `.border-beam`).
 */

interface SpotlightProps extends ComponentProps<'div'> {
  /** Aplica la luz al único hijo (la tarjeta) en lugar de envolverlo en un div. */
  asChild?: boolean;
}

/**
 * Luz suave que sigue al puntero y un brillo en el tramo de borde más cercano.
 * Sólo actualiza dos variables CSS por fotograma, así que no re-renderiza.
 * Las pantallas táctiles la omiten; con el foco del teclado dentro se enciende
 * donde estuvo el puntero por última vez (o en el centro).
 */
export function Spotlight({ asChild = false, className, children, onPointerMove, ...props }: SpotlightProps) {
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    if (event.pointerType === 'touch') return;
    const target = event.currentTarget;
    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const bounds = target.getBoundingClientRect();
      target.style.setProperty('--spotlight-x', `${clientX - bounds.left}px`);
      target.style.setProperty('--spotlight-y', `${clientY - bounds.top}px`);
    });
  };

  const Comp = asChild ? Slot : 'div';
  return (
    <Comp data-slot="spotlight" className={cn('spotlight', className)} onPointerMove={handlePointerMove} {...props}>
      <span aria-hidden="true" className="spotlight-light" />
      <span aria-hidden="true" className="spotlight-light spotlight-ring" />
      <Slottable>{children}</Slottable>
    </Comp>
  );
}

/**
 * Haz de luz que recorre el borde del contenedor. El padre debe estar
 * posicionado; el haz hereda su radio. Con «reducir movimiento» desaparece.
 */
export function BorderBeam({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn('border-beam', className)} />;
}
