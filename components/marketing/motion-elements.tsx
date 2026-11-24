'use client';

import {
  motion,
  useInView,
  useReducedMotion,
  type HTMLMotionProps,
  type Variants,
} from 'framer-motion';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/*
 * Animaciones de entrada de la landing y las páginas públicas.
 *
 * Contrato: el HTML del servidor llega VISIBLE (`initial={false}`), así que
 * nada depende de la hidratación para leerse. Tras hidratar, sólo se ocultan
 * los bloques que siguen por debajo del pliegue —el usuario no puede verlos
 * desaparecer— y se revelan al entrar en pantalla. Lo que ya está a la vista
 * se queda como lo pintó el servidor (la cabecera y el héroe entran con CSS,
 * ver `.public-enter`). Con «reducir movimiento» no se oculta nada.
 */

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const SECTION_DURATION = 0.7;
const ITEM_DURATION = 0.55;
const STAGGER_STEP = 0.08;
const VIEWPORT_MARGIN = '0px 0px -80px 0px';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

type RevealState = 'hidden' | 'visible';
type RevealFrom = 'up' | 'left' | 'right' | 'scale';

interface RevealOffset {
  x?: number;
  y?: number;
  scale?: number;
}

const OFFSETS: Record<RevealFrom, RevealOffset> = {
  up: { y: 28 },
  left: { x: -32 },
  right: { x: 32 },
  scale: { y: 16, scale: 0.96 },
};

/** `hidden` es instantáneo: sólo se aplica a bloques que aún no están en pantalla. */
function revealVariants(from: RevealFrom, duration: number): Variants {
  const { x = 0, y = 0, scale = 1 } = OFFSETS[from];
  return {
    hidden: { opacity: 0, x, y, scale, transition: { duration: 0 } },
    visible: { opacity: 1, x: 0, y: 0, scale: 1, transition: { duration, ease: EASE_OUT } },
  };
}

const SECTION_VARIANTS: Record<RevealFrom, Variants> = {
  up: revealVariants('up', SECTION_DURATION),
  left: revealVariants('left', SECTION_DURATION),
  right: revealVariants('right', SECTION_DURATION),
  scale: revealVariants('scale', SECTION_DURATION),
};

const ITEM_VARIANTS: Record<RevealFrom, Variants> = {
  up: revealVariants('up', ITEM_DURATION),
  left: revealVariants('left', ITEM_DURATION),
  right: revealVariants('right', ITEM_DURATION),
  scale: revealVariants('scale', ITEM_DURATION),
};

const STAGGER_VARIANTS: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: STAGGER_STEP, delayChildren: 0.05 } },
};

/** Oculta el bloque sólo si arranca por debajo del pliegue y lo revela al verse. */
function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const inView = useInView(ref, { once: true, margin: VIEWPORT_MARGIN });
  const [state, setState] = useState<RevealState>('visible');

  useIsomorphicLayoutEffect(() => {
    const node = ref.current;
    if (!node || reduceMotion) return;
    if (node.getBoundingClientRect().top > window.innerHeight) setState('hidden');
  }, [reduceMotion]);

  useEffect(() => {
    if (inView) setState('visible');
  }, [inView]);

  return { ref, state };
}

type MotionDivProps = HTMLMotionProps<'div'> & { children: ReactNode };

interface RevealProps extends MotionDivProps {
  from?: RevealFrom;
}

/** Bloque que aparece al entrar en pantalla. */
export function Reveal({ children, from = 'up', ...props }: RevealProps) {
  const { ref, state } = useScrollReveal();
  return (
    <motion.div ref={ref} data-reveal="" variants={SECTION_VARIANTS[from]} initial={false} animate={state} {...props}>
      {children}
    </motion.div>
  );
}

export function FadeIn(props: MotionDivProps) {
  return <Reveal from="up" {...props} />;
}

export function FadeInLeft(props: MotionDivProps) {
  return <Reveal from="left" {...props} />;
}

export function FadeInRight(props: MotionDivProps) {
  return <Reveal from="right" {...props} />;
}

export function ScaleIn(props: MotionDivProps) {
  return <Reveal from="scale" {...props} />;
}

/** Revela sus `StaggerItem` uno detrás de otro. */
export function StaggerContainer({ children, ...props }: MotionDivProps) {
  const { ref, state } = useScrollReveal();
  return (
    <motion.div ref={ref} data-reveal="" variants={STAGGER_VARIANTS} initial={false} animate={state} {...props}>
      {children}
    </motion.div>
  );
}

/** Hijo de `StaggerContainer`: hereda su estado y entra en su turno. */
export function StaggerItem({ children, from = 'up', ...props }: RevealProps) {
  return (
    <motion.div variants={ITEM_VARIANTS[from]} {...props}>
      {children}
    </motion.div>
  );
}
