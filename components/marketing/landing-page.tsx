'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion, type Transition } from 'framer-motion';
import { UserButton, useAuth } from '@clerk/nextjs';
import { ArrowUpRight, CheckCircle2, Webhook } from '@/components/ui/hugeicons';

import { DashboardLogo } from '@/components/layout/dashboard-logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { ScaleIn, StaggerContainer, StaggerItem } from '@/components/marketing/motion-elements';
import { developerArtwork, featureArtwork, marketingPortraits } from '@/lib/marketing-portraits';
import { cn } from '@/lib/utils';
import { BorderBeam, Spotlight } from '@/components/marketing/card-effects';

export type LandingRole = 'gestores' | 'aliados' | 'developers';

/**
 * Textos de cada perfil. `heading` parte el titular del héroe en dos líneas
 * (la píldora de puntos va entre ambas); `question` y `highlights` alimentan
 * el bloque rosa de su página.
 */
const roleCopy = {
  gestores: {
    heroImage: { src: '/images/access/portal-developers.webp', alt: 'Dos profesionales revisando información en un portátil' },
    label: 'Gestores',
    title: 'Control total para quienes mueven el dinero',
    heading: ['Control total', 'para quienes mueven el dinero'],
    text: 'Administra operaciones, controla billeteras, comisiones y rendimiento de tu red en un solo lugar.',
    href: '/landing/gestores',
    question: '¿Puede una sola cuenta ordenar toda tu red de envíos?',
    tools: { eyebrow: 'Pensado para la operación diaria de tu red', title: 'Todo lo que necesitas para gestionar envíos' },
    highlights: [
      { title: 'Seguimiento de operaciones', text: 'Consulta el estado y la referencia de cada envío de tu red.' },
      { title: 'Comisiones y saldos', text: 'Revisa saldos disponibles y comisiones según los permisos de tu cuenta.' },
      { title: 'Acceso según tu rol', text: 'Cada persona de tu equipo ve solo lo que le corresponde.' },
    ],
  },
  aliados: {
    heroImage: { src: '/images/marketing/aliados-acuerdo.webp', alt: 'Dos profesionales estrechándose la mano' },
    label: 'Aliados',
    title: 'Servicios financieros para ampliar tu alcance',
    heading: ['Servicios financieros', 'para ampliar tu alcance'],
    text: 'Ofrece servicios financieros a tu red con herramientas simples, seguras y sin complicaciones.',
    href: '/landing/aliados',
    question: '¿Puede una sola plataforma ampliar lo que ofreces a tu red?',
    tools: { eyebrow: 'Pensado para crecer con tu red', title: 'Herramientas para ofrecer más a tus clientes' },
    highlights: [
      { title: 'Servicios para tu red', text: 'Ofrece transferencias a tus clientes desde una plataforma web.' },
      { title: 'Saldo a la vista', text: 'Consulta tu saldo y tus movimientos en una sola vista.' },
      { title: 'Soporte y trazabilidad', text: 'El historial de cada operación, para responder a cualquier consulta.' },
    ],
  },
  developers: {
    heroImage: { src: developerArtwork.editor, alt: '' },
    label: 'Developers',
    title: 'La infraestructura para construir sin límites',
    heading: ['La infraestructura', 'para construir sin límites'],
    text: 'Integra nuestras APIs y construye experiencias financieras rápidas, seguras y escalables.',
    href: '/landing/developers',
    question: '¿Puede una sola API conectar tus pagos con todo tu sistema?',
    tools: { eyebrow: 'Pensado para integrar sin fricción', title: 'La infraestructura para avanzar con confianza' },
    highlights: [
      { title: 'Claves de API', text: 'Gestiona las claves con las que tus sistemas se conectan a FondosEG.' },
      { title: 'Webhooks', text: 'Recibe un aviso cuando cambia el estado de una operación.' },
      { title: 'Documentación', text: 'Referencia y ejemplos para integrar sin tener que adivinar.' },
    ],
  },
};

const ROLE_KEYS = Object.keys(roleCopy) as LandingRole[];

/**
 * Herramientas de la sección de lista numerada.
 */
const tools = [
  { name: 'Transferencias', title: 'Transferencias con seguimiento', detail: 'Cada envío queda registrado con su estado y su referencia, desde que lo creas hasta que se completa, para que sepas en qué punto está sin tener que preguntar.', href: '/landing/transferencias-instantaneas', image: featureArtwork['transferencias-instantaneas'] },
  { name: 'Billetera', title: 'Billetera segura', detail: 'Tu saldo disponible y tus movimientos en una sola vista. Cada persona ve únicamente lo que su rol le permite ver.', href: '/landing/billetera-segura', image: featureArtwork['billetera-segura'] },
  { name: 'Trazabilidad', title: 'Trazabilidad completa', detail: 'Revisa el historial de cada operación y descarga reportes cuando necesites conciliar cuentas o responder a una consulta.', href: '/landing/trazabilidad-completa', image: featureArtwork['trazabilidad-completa'] },
  { name: 'Integraciones', title: 'API e integraciones', detail: 'Claves de API, webhooks y documentación para conectar FondosEG con tus propios sistemas y automatizar lo que hoy haces a mano.', href: '/landing/api-integraciones', image: featureArtwork['api-integraciones'] },
];

const developerTools = [
  { name: 'Webhooks', title: 'Eventos de tus operaciones', detail: 'Recibe eventos cuando cambia el estado de un pago o un envío. La guía explica cómo verificar la firma y gestionar los reintentos.', href: '/documentation#webhooks', image: developerArtwork.webhook },
  { name: 'API', title: 'Integra cobros y envíos', detail: 'Consulta la referencia para autenticar las solicitudes y conectar tu aplicación con las billeteras FondosEG.', href: '/landing/api-integraciones', image: developerArtwork.editor },
];

const trust = [
  { title: 'Controles de cumplimiento', text: 'Registra consentimientos y consulta las políticas aplicables a tus operaciones.' },
  { title: 'Acceso protegido', text: 'La autenticación y los permisos por rol ayudan a proteger los datos y las operaciones.' },
  { title: 'Saldos y movimientos', text: 'Consulta el saldo disponible y revisa los movimientos registrados en tu cuenta.' },
  { title: 'Operación transparente', text: 'Revisa comisiones, estados y reportes según los permisos de tu cuenta.' },
];

/** «01», «02»… para la lista numerada. */
function pad(index: number) {
  return String(index + 1).padStart(2, '0');
}

const SLIDE_TRANSITION: Transition = { duration: 0.32, ease: [0.23, 1, 0.32, 1] };

/** Retardo de la entrada CSS (`.public-enter`) de cada pieza visible al cargar. */
function enterDelay(ms: number): CSSProperties {
  return { '--enter-delay': `${ms}ms` } as CSSProperties;
}

/** Enlaces de la barra superior de las páginas públicas. */
const NAV_LINKS = [
  ...ROLE_KEYS.map((key) => ({ href: roleCopy[key].href, label: roleCopy[key].label })),
  { href: '/documentation', label: 'Documentación' },
];

/**
 * Barra superior de la landing: logotipo, enlaces de texto y acciones de
 * sesión. Fija arriba con el tono del héroe; en móvil los enlaces se pliegan
 * en un panel que abre «Menú».
 */
function Header() {
  const { isSignedIn } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const close = () => setOpen(false);

  // Hasta que Clerk resuelve la sesión se muestran las acciones públicas.
  return <header className="lp-nav">
    <div className="lp-shell lp-nav-bar">
      <Link href="/" aria-label="FondosEG inicio" className="lp-nav-logo" onClick={close}>
        <DashboardLogo size="sm" priority iconClassName="h-9 w-9" labelClassName="text-xl" />
      </Link>
      <nav id="lp-nav-menu" aria-label="Principal" className={cn('lp-nav-links', open && 'is-open')}>
        {NAV_LINKS.map((link) => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? 'page' : undefined} onClick={close}>{link.label}</Link>)}
        {isSignedIn ? (
          <Link className="lp-nav-only-mobile" href="/dashboard" onClick={close}>Ir al dashboard</Link>
        ) : (
          <>
            <Link className="lp-nav-only-mobile" href="/login" onClick={close}>Entrar</Link>
            <Link className="lp-nav-only-mobile" href="/register" onClick={close}>Crear una cuenta</Link>
          </>
        )}
      </nav>
      <div className="lp-nav-actions">
        <ThemeToggle />
        {isSignedIn ? <>
          <Link className="lp-btn lp-btn--ink lp-btn--sm" href="/dashboard">Ir al dashboard</Link>
          <UserButton />
        </> : <>
          <Link className="lp-nav-login" href="/login">Entrar</Link>
          <Link className="lp-btn lp-btn--ink lp-btn--sm" href="/register">Crear una cuenta</Link>
        </>}
        <button type="button" className="lp-nav-toggle" aria-expanded={open} aria-controls="lp-nav-menu" onClick={() => setOpen((value) => !value)}>
          {open ? 'Cerrar' : 'Menú'}
        </button>
      </div>
    </div>
  </header>;
}

/** `reducedMotion="user"`: con «reducir movimiento» Framer anula desplazamientos y bucles. */
/**
 * Marco de las páginas públicas: barra superior, contenido y pie.
 * `showFooter={false}` para pantallas de error (404): sin pie, solo la
 * barra para volver a navegar.
 */
export function PublicMarketingLayout({ children, showFooter = true }: { children: ReactNode; showFooter?: boolean }) {
  return <MotionConfig reducedMotion="user">
    <div className="landing-root">
      <a className="landing-skip-link" href="#landing-content">Saltar al contenido</a>
      <Header />
      <main id="landing-content">{children}</main>
      {showFooter && <Footer />}
    </div>
  </MotionConfig>;
}

/* =========================================================================
   SECCIONES DE LA LANDING
   Cuatro «vistas»: héroe claro con retícula, lista numerada sobre tinta,
   bloque rosa de perfiles y cierre en tinta con la marca a gran tamaño.
   Los estilos viven en app/styles/landing-sections.css (prefijo `lp-`).
   ========================================================================= */

function PortraitGroup() {
  return <span className="lp-hero-faces" aria-hidden="true">
    {ROLE_KEYS.map((role) => <span key={role}>
      <Image src={marketingPortraits[role]} alt="" fill sizes="64px" />
    </span>)}
  </span>;
}

/** Héroe: titular grande con píldoras incrustadas y la tarjeta del producto. */
function HeroSection() {
  return <section className="lp-hero">
    <div className="lp-hero-grid" aria-hidden="true"><i /><i /><i /></div>
    <div className="lp-hero-inner">
      <div className="lp-hero-headline public-enter" style={enterDelay(0)}>
        <span className="lp-chip lp-chip--cream lp-hero-tag">Para gestores y aliados</span>
        <h1>
          Mueve dinero <span className="lp-hero-dots" aria-hidden="true"><i /><i /><i /></span> con velocidad,{' '}
          <br className="lp-hero-break" />
          control <PortraitGroup /> y confianza
        </h1>
        <span className="lp-chip lp-chip--brand lp-hero-float">Envíos con seguimiento</span>
      </div>
      <p className="lp-hero-lead public-enter" style={enterDelay(80)}>
        FondosEG centraliza tus transferencias, saldos y movimientos para que puedas seguir tus operaciones desde un solo lugar.
      </p>
      <div className="lp-hero-card lp-hero-dashboard public-enter public-enter--visual" style={enterDelay(160)}>
        <div className="lp-hero-card-back" aria-hidden="true" />
        <div className="lp-hero-card-front">
          <div className="lp-hero-card-media">
            {(['light', 'dark'] as const).map((theme) => (
              <Image
                key={theme}
                className={`lp-dashboard-${theme}`}
                src={`/images/marketing/dashboard-${theme}.webp`}
                alt="Panel de FondosEG con envíos en tránsito, volumen semanal, comisiones y saldo disponible"
                fill
                fetchPriority="high"
                sizes="(max-width: 1040px) 94vw, 960px"
              />
            ))}
          </div>
          <div className="lp-hero-card-foot">
            <p>Tus operaciones,<br />en un solo lugar.</p>
            <Link className="lp-btn lp-btn--brand" href="/register">Crear una cuenta</Link>
          </div>
        </div>
      </div>
    </div>
  </section>;
}

const STRIP_ITEMS = ['Envíos con seguimiento', 'Billetera segura', 'Trazabilidad', 'Acceso por rol', 'API e integraciones'];

/** Destello de ocho puntas que separa los rótulos de la franja. */
function StripStar() {
  return <svg className="lp-strip-star" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 1v22M1 12h22M4.2 4.2l15.6 15.6M19.8 4.2 4.2 19.8" />
  </svg>;
}

/**
 * «Hombro» de tinta a cada lado de la franja: arranca plano arriba y baja en
 * una curva suave hasta la línea inferior, donde continúa la tinta.
 */
function StripShoulder({ side }: { side: 'left' | 'right' }) {
  return <svg className={`lp-strip-shoulder lp-strip-shoulder--${side}`} viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 0H78C100 0 112 8 126 24L144 44C154 55 166 60 184 60H200V61H0Z" />
  </svg>;
}

/**
 * Franja de transición entre el héroe y la lista sobre tinta: una pestaña
 * clara con las capacidades, cuyos lados se funden en curva con la tinta.
 * En pantallas estrechas se desplaza en bucle (la copia va aria-hidden).
 */
function HighlightsStrip() {
  const row = (hidden: boolean) => <ul className="lp-strip-row" aria-hidden={hidden || undefined}>
    {STRIP_ITEMS.map((item) => <li key={item}>
      <StripStar />
      <span>{item}</span>
    </li>)}
  </ul>;
  return <div className="lp-strip">
    <StripShoulder side="left" />
    <StripShoulder side="right" />
    <div className="lp-strip-tab">
      <div className="lp-strip-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  </div>;
}

/**
 * Lista numerada sobre tinta. La herramienta activa (por puntero o foco) se
 * ilumina, su número pasa a la izquierda y a la derecha cambian la foto y su
 * explicación, que entra por la izquierda.
 */
function ToolsSection({ eyebrow, title, developer = false }: { eyebrow: string; title: string; developer?: boolean }) {
  const [active, setActive] = useState(0);
  const items = developer ? developerTools : tools;
  const tool = items[active];

  return <section className={cn('lp-tools', developer && 'lp-tools--technical')}>
    <div className="lp-shell">
      <div className="lp-tools-top">
        <p>{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      <div className="lp-tools-body">
        <span className="lp-tools-index" aria-hidden="true">{pad(active)}</span>
        <ol className="lp-tools-list">
          {items.map((item, index) => <li key={item.href}>
            <Link
              href={item.href}
              className={cn('lp-tools-item', index === active && 'is-active')}
              aria-current={index === active ? 'true' : undefined}
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
            >
              {item.name}<sup>{pad(index)}</sup>
            </Link>
          </li>)}
        </ol>
        <div className="lp-tools-aside">
          <div className="lp-tools-photo">
            <AnimatePresence initial={false}>
              <motion.div key={active} className="lp-tools-photo-layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                <Image src={tool.image} alt="" fill sizes="(max-width: 900px) 90vw, 420px" />
              </motion.div>
            </AnimatePresence>
          </div>
          <span className="lp-chip lp-chip--brand lp-tools-chip">{tool.title}</span>
          <div className="lp-tools-detail" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p key={active} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={SLIDE_TRANSITION}>
                {tool.detail}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  </section>;
}

/** Bloque rosa: pregunta grande, perfiles a la izquierda y una vista de ejemplo del panel. */
function RolesSection() {
  return <section className="lp-roles">
    <div className="lp-shell">
      <div className="lp-roles-head">
        <h2>¿Puede una sola plataforma ordenar toda tu red?</h2>
        <Link href="/register" className="lp-round-link lp-round-link--cream" aria-label="Crear una cuenta"><ArrowUpRight aria-hidden="true" /></Link>
      </div>
      <div className="lp-roles-body">
        <div className="lp-roles-left">
          <StaggerContainer className="lp-roles-list">
            {ROLE_KEYS.map((key) => {
              const role = roleCopy[key];
              return <StaggerItem key={key} from="left">
                <Spotlight asChild>
                  <Link href={role.href} className="role-card">
                    <strong>{role.label}</strong>
                    <span>{role.text}</span>
                  </Link>
                </Spotlight>
              </StaggerItem>;
            })}
          </StaggerContainer>
          <div className="lp-roles-stat">
            <PortraitGroup />
            <strong>3</strong>
            <p>perfiles, cada uno con su propia experiencia</p>
          </div>
        </div>
        <BalancePreview />
      </div>
    </div>
  </section>;
}

/** Vista de ejemplo del panel: saldo disponible y último envío. */
function BalancePreview({ role = 'aliados' }: { role?: LandingRole }) {
  return <div className="lp-roles-preview" role="img" aria-label="Vista de ejemplo del panel de FondosEG: saldo disponible y último envío">
    <div className="lp-preview-balance">
      <div className="lp-preview-top">
        <DashboardLogo size="sm" onDark iconClassName="h-7 w-7" labelClassName="text-lg" />
        <div className="lp-preview-profile">
          <span className="lp-chip lp-chip--brand">Vista de ejemplo</span>
          <Image src={marketingPortraits[role]} alt="" width={52} height={52} />
        </div>
      </div>
      <p>Saldo disponible</p>
      <strong>2.409.000 <small>XAF</small></strong>
    </div>
    <div className="lp-preview-transfer">
      <div><span>Último envío</span><strong>Completado</strong></div>
      <b>150.000 <small>XAF</small></b>
    </div>
  </div>;
}

const WEBHOOK_SAMPLE = `{
  "event": "transfer.completed",
  "amount": 150000,
  "currency": "XAF"
}`;

/** Vista de ejemplo para developers: el aviso de un webhook. */
function WebhookPreview() {
  return <div className="lp-roles-preview" role="img" aria-label="Vista de ejemplo de un aviso de webhook de FondosEG">
    <div className="lp-preview-balance">
      <div className="lp-preview-top">
        <DashboardLogo size="sm" onDark iconClassName="h-7 w-7" labelClassName="text-lg" />
        <div className="lp-preview-profile">
          <span className="lp-chip lp-chip--brand">Vista de ejemplo</span>
          <Webhook className="lp-webhook-icon" aria-hidden="true" />
        </div>
      </div>
      <p>Aviso de webhook</p>
      <pre className="lp-preview-code"><code>{WEBHOOK_SAMPLE}</code></pre>
    </div>
    <div className="lp-preview-transfer">
      <div><span>Entrega</span><strong>Recibido</strong></div>
      <b>200 <small>OK</small></b>
    </div>
  </div>;
}

/** Héroe de cada perfil: mismo esquema que el de la portada. */
function RoleHero({ role }: { role: LandingRole }) {
  const copy = roleCopy[role];
  const isDevelopers = role === 'developers';
  return <section className="lp-hero lp-hero--role">
    <div className="lp-hero-grid" aria-hidden="true"><i /><i /><i /></div>
    <div className="lp-hero-inner">
      <div className="lp-hero-headline public-enter" style={enterDelay(0)}>
        <span className="lp-chip lp-chip--cream lp-hero-tag">Para {copy.label.toLowerCase()}</span>
        <h1 className="lp-hero-title--role">
          {copy.heading[0]} <span className="lp-hero-dots" aria-hidden="true"><i /><i /><i /></span>
          <br className="lp-hero-break" />
          {' '}{copy.heading[1]}
        </h1>
      </div>
      <p className="lp-hero-lead public-enter" style={enterDelay(80)}>{copy.text}</p>
      <div className="lp-hero-card public-enter public-enter--visual" style={enterDelay(160)}>
        <div className="lp-hero-card-back" aria-hidden="true" />
        <div className="lp-hero-card-front">
          <div className="lp-hero-card-media">
            <Image src={copy.heroImage.src} alt={copy.heroImage.alt} fill preload sizes="(max-width: 720px) 92vw, 640px" />
          </div>
          <div className="lp-hero-card-foot">
            <p>{isDevelopers ? <>API y webhooks<br />para tu aplicación.</> : <>{copy.label}:<br />todo en un solo lugar.</>}</p>
            <div className="lp-hero-card-actions">
              <Link className="lp-btn lp-btn--ghost" href={isDevelopers ? '/developers-portal' : '/login'}>{isDevelopers ? 'Abrir portal' : 'Iniciar sesión'}</Link>
              <Link className="lp-btn lp-btn--brand" href={isDevelopers ? '/documentation' : '/register'}>{isDevelopers ? 'Ver documentación' : 'Crear una cuenta'}</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>;
}

/** Bloque rosa de cada perfil: su pregunta, tres claves y una vista de ejemplo. */
function RoleFocusSection({ role }: { role: LandingRole }) {
  const copy = roleCopy[role];
  const isDevelopers = role === 'developers';
  return <section className="lp-roles">
    <div className="lp-shell">
      <div className="lp-roles-head">
        <h2>{copy.question}</h2>
        <Link href={isDevelopers ? '/documentation#webhooks' : '/register'} className="lp-round-link lp-round-link--cream" aria-label={isDevelopers ? 'Ver guía de webhooks' : 'Crear una cuenta'}><ArrowUpRight aria-hidden="true" /></Link>
      </div>
      <div className="lp-roles-body">
        <div className="lp-roles-left">
          <StaggerContainer className="lp-roles-list">
            {copy.highlights.map((item, index) => <StaggerItem key={item.title} from="left">
              <div className="lp-focus-item">
                <strong><sup>{pad(index)}</sup>{item.title}</strong>
                <span>{item.text}</span>
              </div>
            </StaggerItem>)}
          </StaggerContainer>
          <nav className="lp-roles-others" aria-label="Otros perfiles">
            <p>Otros perfiles</p>
            <div>
              {ROLE_KEYS.filter((key) => key !== role).map((key) => <Link key={key} className="lp-chip lp-chip--cream" href={roleCopy[key].href}>{roleCopy[key].label}</Link>)}
            </div>
          </nav>
        </div>
        {isDevelopers ? <WebhookPreview /> : <BalancePreview role={role} />}
      </div>
    </div>
  </section>;
}

/** Cuatro garantías en una franja partida por líneas finas. */
function TrustSection() {
  return <section className="lp-trust">
    <div className="lp-shell">
      <div className="lp-section-head">
        <p>Confianza en cada movimiento</p>
        <h2>Infraestructura sólida para operaciones seguras</h2>
      </div>
      <StaggerContainer className="lp-trust-grid">
        {trust.map((item, index) => <StaggerItem key={item.title}>
          <Spotlight asChild>
            <article className="trust-card"><span>{pad(index)}</span><h3>{item.title}</h3><p>{item.text}</p></article>
          </Spotlight>
        </StaggerItem>)}
      </StaggerContainer>
    </div>
  </section>;
}

/** Cierre en tinta: invitación a contactar y crear una cuenta (parte alta del pie). */
function CtaSection({ developer = false }: { developer?: boolean }) {
  const href = developer ? '/developers-portal/register' : '/register';
  const label = developer ? 'Crear cuenta de desarrollador' : 'Crear una cuenta';
  return <ScaleIn>
    <section className="cta-section">
      <BorderBeam />
      <div className="lp-cta-brand">
        <DashboardLogo size="md" onDark labelClassName="text-2xl" />
        <Link href={href} className="lp-round-link lp-round-link--brand" aria-label={label}><ArrowUpRight aria-hidden="true" /></Link>
      </div>
      <div className="lp-cta-copy">
        <h2>{developer ? '¿Necesitas ayuda con tu integración?' : 'Nos encantaría ayudarte a ordenar tus operaciones.'}</h2>
        <div className="lp-cta-row">
          <a href="mailto:soporte@fondoseg.com">soporte@fondoseg.com</a>
          {!developer && <PortraitGroup />}
          <Link className="lp-btn lp-btn--brand" href={href}>{label}</Link>
        </div>
        <p>{(developer ? ['Documentación API', 'Webhooks firmados'] : ['Acceso web', 'Sin instalación', 'Seguimiento de operaciones']).map((item) => <span key={item}><CheckCircle2 aria-hidden="true" />{item}</span>)}</p>
      </div>
    </section>
  </ScaleIn>;
}

const FOOTER_COLUMNS = [
  { title: 'Producto', links: [{ label: 'Funciones', href: '/landing/funciones' }, { label: 'Seguridad', href: '/landing/seguridad' }, { label: 'Precios', href: '/landing/precios' }, { label: 'Novedades', href: '/landing/novedades' }] },
  { title: 'Para gestores', links: [{ label: 'Dashboard', href: '/landing/dashboard' }, { label: 'Liquidaciones', href: '/landing/liquidaciones' }, { label: 'Reportes', href: '/landing/reportes' }, { label: 'Soporte', href: '/landing/soporte' }] },
  { title: 'Developers', links: [{ label: 'Documentación', href: '/documentation' }, { label: 'API Reference', href: '/landing/api-reference' }, { label: 'Sandbox', href: '/landing/sandbox' }, { label: 'Estado de API', href: '/landing/estado-api' }] },
  { title: 'Legal', links: [{ label: 'Términos y condiciones', href: '/landing/terminos' }, { label: 'Política de privacidad', href: '/landing/privacidad' }, { label: 'Cumplimiento', href: '/landing/cumplimiento' }, { label: 'Cookies', href: '/landing/cookies' }] },
];

const SOCIAL_LINKS = [
  { label: 'Facebook', href: 'https://facebook.com/fondoseg' },
  { label: 'LinkedIn', href: 'https://linkedin.com/company/fondoseg' },
  { label: 'X', href: 'https://x.com/fondoseg' },
  { label: 'YouTube', href: 'https://youtube.com/@FondosEG' },
];

/** Pie en tinta: columnas de enlaces y la marca a gran tamaño con sus píldoras. */
function Footer() {
  return <footer className="lp-footer">
    <div className="lp-shell">
      <div className="lp-footer-cols">
        <div className="lp-footer-about">
          <p>FondosEG<br />Transferencias, saldos y seguimiento de operaciones en una sola plataforma.</p>
          <p className="lp-footer-social">{SOCIAL_LINKS.map((link) => <a key={link.href} href={link.href} target="_blank" rel="noreferrer">{link.label}</a>)}</p>
        </div>
        {FOOTER_COLUMNS.map((column) => <nav key={column.title} aria-label={column.title}>
          <h4>{column.title}</h4>
          {column.links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
        </nav>)}
      </div>
      <div className="lp-wordmark" aria-hidden="true">
        <span>FondosEG</span>
        <i className="lp-chip lp-chip--cream lp-wordmark-chip lp-wordmark-chip--a">Seguimiento claro</i>
        <i className="lp-chip lp-chip--brand lp-wordmark-chip lp-wordmark-chip--b">Transferencias</i>
        <i className="lp-chip lp-chip--rose lp-wordmark-chip lp-wordmark-chip--c">Acceso web</i>
      </div>
      <p className="lp-footer-regulatory">FondosEG es un proveedor tecnológico. No es una entidad de crédito ni un establecimiento de pago autorizado y no recibe fondos del público. Los servicios de pago con dinero real los presta el proveedor autorizado que se identifica en cada operación. Consulta los <Link href="/landing/terminos">Términos y condiciones</Link>.</p>
      <p className="lp-copyright">© {new Date().getFullYear()} FondosEG. Todos los derechos reservados.</p>
    </div>
  </footer>;
}

export function LandingPage() {
  return <PublicMarketingLayout>
    <HeroSection />
    <HighlightsStrip />
    <ToolsSection eyebrow="Pensado para la claridad, el control y la operación diaria" title="¿Puede una sola cuenta simplificar tu operación?" />
    <RolesSection />
    <TrustSection />
    <CtaSection />
  </PublicMarketingLayout>;
}

export function RoleLandingPage({ role }: { role: LandingRole }) {
  const { tools: toolsCopy } = roleCopy[role];
  const isDevelopers = role === 'developers';
  return <PublicMarketingLayout>
    <RoleHero role={role} />
    <HighlightsStrip />
    <ToolsSection eyebrow={toolsCopy.eyebrow} title={toolsCopy.title} developer={isDevelopers} />
    <RoleFocusSection role={role} />
    <TrustSection />
    <CtaSection developer={isDevelopers} />
  </PublicMarketingLayout>;
}
