'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MotionConfig, motion, useReducedMotion, type Transition } from 'framer-motion';
import { UserButton, useAuth } from '@clerk/nextjs';
import {
  ArrowRight, BarChart3, BookOpen, CheckCircle2, ChevronDown,
  Code2, Eye, Facebook, Linkedin, LockKeyhole, Mail,
  Menu, Phone, ShieldCheck, TrendingUp, Twitter,
  Users, WalletCards, X, Youtube, Zap,
} from '@/components/ui/hugeicons';

import { DashboardLogo } from '@/components/layout/dashboard-logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/utils';
import { ScaleIn, StaggerContainer, StaggerItem } from '@/components/marketing/motion-elements';
import { BorderBeam, Spotlight } from '@/components/marketing/card-effects';

export type LandingRole = 'gestores' | 'aliados' | 'developers';

const roleCopy = {
  gestores: { label: 'Gestores', title: 'Control total para quienes mueven el dinero', text: 'Administra operaciones, controla billeteras, comisiones y rendimiento de tu red en un solo lugar.', href: '/landing/gestores', icon: Users },
  aliados: { label: 'Aliados', title: 'Servicios financieros para ampliar tu alcance', text: 'Ofrece servicios financieros a tu red con herramientas simples, seguras y sin complicaciones.', href: '/landing/aliados', icon: WalletCards },
  developers: { label: 'Developers', title: 'La infraestructura para construir sin límites', text: 'Integra nuestras APIs y construye experiencias financieras rápidas, seguras y escalables.', href: '/landing/developers', icon: Code2 },
};

const tools = [
  { icon: Zap, title: 'Transferencias\ncon seguimiento', text: 'Crea y consulta transferencias desde un solo lugar, con estados y referencias para seguir cada operación.', href: '/landing/transferencias-instantaneas' },
  { icon: LockKeyhole, title: 'Billetera\nsegura', text: 'Consulta tu saldo y movimientos con acceso protegido según tu cuenta y tus permisos.', href: '/landing/billetera-segura' },
  { icon: TrendingUp, title: 'Trazabilidad\ncompleta', text: 'Visualiza cada movimiento, descarga reportes y da seguimiento operativo con total transparencia.', href: '/landing/trazabilidad-completa' },
  { icon: Code2, title: 'API e\nintegraciones', text: 'Conecta FondosEG con tus sistemas para automatizar pagos, conciliaciones y flujos de trabajo.', href: '/landing/api-integraciones' },
];

const trust = [
  { icon: ShieldCheck, title: 'Controles de\ncumplimiento', text: 'Registra consentimientos y consulta las políticas aplicables a tus operaciones.' },
  { icon: LockKeyhole, title: 'Acceso\nprotegido', text: 'La autenticación y los permisos por rol ayudan a proteger los datos y las operaciones.' },
  { icon: BarChart3, title: 'Saldos y\nmovimientos', text: 'Consulta el saldo disponible y revisa los movimientos registrados en tu cuenta.' },
  { icon: Eye, title: 'Operación\ntransparente', text: 'Revisa comisiones, estados y reportes según los permisos de tu cuenta.' },
];

const heroChecks = ['Acceso web', 'Sin instalación', 'Seguimiento claro'];
const roleHighlights = ['Seguimiento de operaciones', 'Acceso según tu rol', 'Soporte y trazabilidad'];

/** Elevación al pasar el ratón por las tarjetas (Framer no la aplica con el dedo). */
const CARD_HOVER = { y: -4 };
const CARD_HOVER_TRANSITION: Transition = { type: 'spring', stiffness: 420, damping: 32 };

/** Retardo de la entrada CSS (`.public-enter`) de cada pieza visible al cargar. */
function enterDelay(ms: number): CSSProperties {
  return { '--enter-delay': `${ms}ms` } as CSSProperties;
}

/** Vaivén lento y continuo de los adornos del héroe. */
function floatLoop(duration: number): Transition {
  return { duration, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' };
}

function Header() {
  const { isSignedIn } = useAuth();
  const [open, setOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [mobileResourcesOpen, setMobileResourcesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const resourcesRef = useRef<HTMLDivElement>(null);
  const resourcesButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  // El menú móvil se cierra con Escape y devuelve el foco al botón que lo abrió.
  useEffect(() => {
    if (!open && !resourcesOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (open) {
        setOpen(false);
        menuButtonRef.current?.focus();
      } else {
        setResourcesOpen(false);
        resourcesButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, resourcesOpen]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    const closeResources = (event: MouseEvent) => {
      if (!resourcesRef.current?.contains(event.target as Node)) setResourcesOpen(false);
    };
    document.addEventListener('mousedown', closeResources);
    return () => document.removeEventListener('mousedown', closeResources);
  }, []);
  return <header className={cn('landing-header public-enter', scrolled && 'landing-header--scrolled')}>
    <div className="landing-nav">
      {/* Mismas medidas que la marca del dashboard: el logotipo se ve igual
          en toda la aplicación. */}
      <Link href="/" aria-label="FondosEG inicio"><DashboardLogo size="md" priority labelClassName="text-xl md:text-2xl" /></Link>
      <nav className="landing-navlinks">
        <Link href="/landing/gestores">Gestores</Link><Link href="/landing/aliados">Aliados</Link><Link href="/landing/developers">Developers</Link>
        <div
          className="resources-dropdown"
          ref={resourcesRef}
          onMouseEnter={() => setResourcesOpen(true)}
          onMouseLeave={() => setResourcesOpen(false)}
          onFocus={() => setResourcesOpen(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setResourcesOpen(false);
          }}
        >
          <button ref={resourcesButtonRef} type="button" aria-expanded={resourcesOpen} aria-controls={resourcesOpen ? 'landing-resources-menu' : undefined} onClick={() => setResourcesOpen(current => !current)}>Recursos <ChevronDown className={cn('size-3', resourcesOpen && 'rotate-180')} /></button>
          {resourcesOpen && <div id="landing-resources-menu" className="resources-menu"><Link href="/documentation" onClick={() => setResourcesOpen(false)}><BookOpen /> <span><strong>Documentación</strong><small>Guías, API y recursos técnicos</small></span><ArrowRight /></Link></div>}
        </div>
      </nav>
      <div className="landing-actions">
        <ThemeToggle />
        {/* Hasta que Clerk resuelve la sesión se muestran los enlaces públicos:
            evita un hueco durante la carga y no filtra estado de sesión. */}
        {isSignedIn ? (
          <>
            <Link className="btn-secondary" href="/dashboard">Ir al dashboard</Link>
            <UserButton />
          </>
        ) : (
          <>
            <Link className="btn-secondary" href="/login">Entrar</Link>
            <Link className="btn-primary" href="/register">Crear una cuenta <ArrowRight /></Link>
          </>
        )}
        <button ref={menuButtonRef} type="button" className="menu-button" onClick={() => setOpen(!open)} aria-label={open ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={open} aria-controls={open ? 'landing-mobile-menu' : undefined}>{open ? <X /> : <Menu />}</button>
      </div>
    </div>
    {/* Cualquier enlace del menú lo cierra al navegar (delegación en el <nav>). */}
    {open && <nav id="landing-mobile-menu" aria-label="Menú principal" className="mobile-menu" onClick={(event) => { if ((event.target as HTMLElement).closest('a')) setOpen(false); }}><Link href="/landing/gestores">Gestores</Link><Link href="/landing/aliados">Aliados</Link><Link href="/landing/developers">Developers</Link><button type="button" aria-expanded={mobileResourcesOpen} aria-controls={mobileResourcesOpen ? 'landing-mobile-resources' : undefined} onClick={() => setMobileResourcesOpen(current => !current)}>Recursos <ChevronDown className={cn(mobileResourcesOpen && 'rotate-180')} /></button>{mobileResourcesOpen && <Link id="landing-mobile-resources" className="mobile-submenu-link" href="/documentation"><BookOpen /> Documentación</Link>}{isSignedIn ? <Link href="/dashboard">Ir al dashboard</Link> : <Link href="/login">Entrar</Link>}</nav>}
  </header>;
}

/** `reducedMotion="user"`: con «reducir movimiento» Framer anula desplazamientos y bucles. */
function Shell({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">
    <div className="landing-root">
      <a className="landing-skip-link" href="#landing-content">Saltar al contenido</a>
      <Header />
      <main id="landing-content">{children}</main>
      <Footer />
    </div>
  </MotionConfig>;
}

/** Antetítulo y título entran escalonados. */
function SectionTitle({ eyebrow, children }: { eyebrow: string; children: ReactNode }) {
  return <StaggerContainer className="section-heading">
    <StaggerItem><p>{eyebrow}</p></StaggerItem>
    <StaggerItem><h2>{children}</h2></StaggerItem>
  </StaggerContainer>;
}

function Footer() {
  return <footer className="landing-footer">
    <StaggerContainer className="footer-grid">
      <StaggerItem className="footer-brand"><DashboardLogo size="md" labelClassName="text-xl" /><p>Transferencias, saldos y seguimiento de operaciones en una sola plataforma.</p><div className="socials"><a href="https://facebook.com/fondoseg" target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook /></a><a href="https://linkedin.com/company/fondoseg" target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin /></a><a href="https://x.com/fondoseg" target="_blank" rel="noreferrer" aria-label="X / Twitter"><Twitter /></a><a href="https://youtube.com/@FondosEG" target="_blank" rel="noreferrer" aria-label="YouTube"><Youtube /></a></div></StaggerItem>
      <FooterLinks title="Producto" links={[{label:'Funciones',href:'/landing/funciones'},{label:'Seguridad',href:'/landing/seguridad'},{label:'Precios',href:'/landing/precios'},{label:'Novedades',href:'/landing/novedades'}]} />
      <FooterLinks title="Para gestores" links={[{label:'Dashboard',href:'/landing/dashboard'},{label:'Liquidaciones',href:'/landing/liquidaciones'},{label:'Reportes',href:'/landing/reportes'},{label:'Soporte',href:'/landing/soporte'}]} />
      <FooterLinks title="Developers" links={[{label:'Documentación',href:'/documentation'},{label:'API Reference',href:'/landing/api-reference'},{label:'Sandbox',href:'/landing/sandbox'},{label:'Estado de API',href:'/landing/estado-api'}]} />
      <FooterLinks title="Legal" links={[{label:'Términos y condiciones',href:'/landing/terminos'},{label:'Política de privacidad',href:'/landing/privacidad'},{label:'Cumplimiento',href:'/landing/cumplimiento'},{label:'Cookies',href:'/landing/cookies'}]} />
      <StaggerItem className="footer-help"><h4>¿Necesitas ayuda?</h4><a href="mailto:soporte@fondoseg.com"><Mail /> soporte@fondoseg.com</a><p><Phone /> +240 555 984 943</p></StaggerItem>
    </StaggerContainer>
    <p className="copyright">© {new Date().getFullYear()} FondosEG. Todos los derechos reservados.</p>
  </footer>;
}

function FooterLinks({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return <StaggerItem><h4>{title}</h4>{links.map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}</StaggerItem>;
}

/** Maqueta flotando con dos órbitas que oscilan; parte de la pose que pinta el servidor. */
function HeroVisual() {
  const reduceMotion = useReducedMotion();
  return <div className="hero-visual public-enter public-enter--visual" style={enterDelay(180)}>
    <motion.div className="orbit orbit-a" style={{ rotate: -9 }} animate={reduceMotion ? undefined : { rotate: -4 }} transition={floatLoop(9)} />
    <motion.div className="orbit orbit-b" style={{ rotate: 8 }} animate={reduceMotion ? undefined : { rotate: 12 }} transition={floatLoop(11)} />
    <motion.div className="hero-mockup" animate={reduceMotion ? undefined : { y: -10 }} transition={floatLoop(4.5)}>
      <Image src="/mockup.png" alt="Panel de FondosEG en ordenador, tableta y móvil" width={2048} height={1228} priority />
    </motion.div>
  </div>;
}

function HeroSection() {
  return <section className="hero-section">
    <div className="hero-copy">
      <span className="hero-pill public-enter" style={enterDelay(0)}><i aria-hidden="true" />Tus operaciones en un solo lugar</span>
      <h1 className="public-enter" style={enterDelay(70)}>Mueve dinero con velocidad, control y confianza</h1>
      <p className="public-enter" style={enterDelay(140)}>FondosEG centraliza tus transferencias, saldos y movimientos para que puedas seguir tus operaciones desde un solo lugar.</p>
      <div className="hero-buttons public-enter" style={enterDelay(210)}><Link className="btn-primary" href="/register">Crear una cuenta <ArrowRight /></Link><Link className="demo-button" href="/landing/funciones">Conocer funciones <ArrowRight /></Link></div>
      <div className="hero-checks public-enter" style={enterDelay(280)}>{heroChecks.map((check) => <span key={check}><CheckCircle2 />{check}</span>)}</div>
    </div>
    <HeroVisual />
  </section>;
}

function ToolsSection({ eyebrow, title }: { eyebrow: string; title: string }) {
  return <section className="landing-section">
    <SectionTitle eyebrow={eyebrow}>{title}</SectionTitle>
    <StaggerContainer className="feature-grid">
      {tools.map(({ icon: Icon, ...tool }) => <StaggerItem key={tool.title} whileHover={CARD_HOVER} transition={CARD_HOVER_TRANSITION}>
        <Spotlight asChild>
          <article className="feature-card">
            <div className="icon-box"><Icon /></div>
            <h3>{tool.title}</h3>
            <p>{tool.text}</p>
            <Link href={tool.href} aria-label={`Más información sobre ${tool.title.replace('\n', ' ')}`}>Saber más <ArrowRight /></Link>
          </article>
        </Spotlight>
      </StaggerItem>)}
    </StaggerContainer>
  </section>;
}

function RolesSection() {
  return <section className="landing-section roles-section">
    <SectionTitle eyebrow="PARA CADA ROL, UNA EXPERIENCIA PENSADA PARA TI">Encuentra tu forma de operar</SectionTitle>
    <StaggerContainer className="role-grid">
      {(Object.keys(roleCopy) as LandingRole[]).map((key) => {
        const role = roleCopy[key];
        const Icon = role.icon;
        return <StaggerItem key={key} from="scale" className="role-grid-item" whileHover={CARD_HOVER} transition={CARD_HOVER_TRANSITION}>
          <Spotlight asChild>
            <Link href={role.href} className="role-card">
              <div className="role-card-content"><h3>{role.label}</h3><p>{role.text}</p><strong>Conocer más <ArrowRight /></strong></div>
              <div className="role-art" aria-hidden="true"><Icon /></div>
            </Link>
          </Spotlight>
        </StaggerItem>;
      })}
    </StaggerContainer>
  </section>;
}

function TrustSection() {
  return <section className="landing-section">
    <SectionTitle eyebrow="CONFIANZA EN CADA MOVIMIENTO">Infraestructura sólida para operaciones seguras</SectionTitle>
    <StaggerContainer className="trust-grid">
      {trust.map(({ icon: Icon, ...item }) => <StaggerItem key={item.title} from="left">
        <Spotlight asChild>
          <article className="trust-card"><div><Icon /></div><section><h3>{item.title}</h3><p>{item.text}</p></section></article>
        </Spotlight>
      </StaggerItem>)}
    </StaggerContainer>
  </section>;
}

function CtaSection() {
  return <ScaleIn>
    <section className="cta-section">
      <BorderBeam />
      <div><h2>Comienza con <span>FondosEG</span></h2><p>Crea tu cuenta y consulta las herramientas disponibles<br/>para gestionar tus operaciones con claridad.</p></div>
      <div className="cta-actions"><Link className="btn-primary" href="/register">Crear una cuenta <ArrowRight /></Link><p>{['Acceso web', 'Sin instalación', 'Seguimiento de operaciones'].map((item) => <span key={item}><CheckCircle2 />{item}</span>)}</p></div>
    </section>
  </ScaleIn>;
}

export function LandingPage() {
  return <Shell>
    <HeroSection />
    <ToolsSection eyebrow="TODO LO QUE NECESITAS" title="Potentes herramientas para mover tu negocio" />
    <RolesSection />
    <TrustSection />
    <CtaSection />
  </Shell>;
}

export function RoleLandingPage({ role }: { role: LandingRole }) {
  const copy = roleCopy[role];
  const isDevelopers = role === 'developers';
  return <Shell>
    <section className="role-detail">
      <div className="public-enter">
        <span className="hero-pill"><i aria-hidden="true" />{copy.label}</span>
        <h1>{copy.title}</h1>
        <p>{copy.text} FondosEG reúne control, seguridad y trazabilidad en una experiencia creada para tu equipo.</p>
        <div className="hero-buttons"><Link className="btn-primary" href="/register">Crear una cuenta <ArrowRight/></Link><Link className="demo-button" href={isDevelopers ? '/developers-portal' : '/login'}>{isDevelopers ? 'Abrir portal' : 'Iniciar sesión'}</Link></div>
      </div>
      <div className="role-detail-card public-enter" style={enterDelay(140)}>
        <h2>{copy.label}</h2>
        {roleHighlights.map((item) => <p key={item}><CheckCircle2 />{item}</p>)}
      </div>
    </section>
    <ToolsSection eyebrow="TODO EN UN SOLO LUGAR" title="La infraestructura para avanzar con confianza" />
  </Shell>;
}
