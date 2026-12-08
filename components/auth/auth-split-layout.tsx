import Image from 'next/image';
import Link from 'next/link';
import { AuthFormAvailability } from '@/components/auth/auth-form-availability';
import { DashboardLogo } from '@/components/layout/dashboard-logo';
import { ThemeToggle } from '@/components/theme-toggle';
const editorialCaptions = {
  login: ['Tus operaciones,', 'en un solo lugar.'],
  registro: ['Empieza a mover', 'tu dinero con FondosEG.'],
  alta: ['Prepara tu cuenta', 'para empezar a operar.'],
  'acceso-developers': ['Tus aplicaciones,', 'en un solo lugar.'],
  'registro-developers': ['Conecta tu aplicación', 'con FondosEG.'],
} as const;

/** Ruta que muestra la barra de la ventana del panel derecho. */
const editorialContext: Record<keyof typeof editorialCaptions, string> = {
  login: 'fondoseg.com/dashboard',
  registro: 'fondoseg.com/dashboard',
  alta: 'fondoseg.com/dashboard',
  'acceso-developers': 'fondoseg.com/developers-portal',
  'registro-developers': 'fondoseg.com/developers-portal',
};

export function AuthSplitLayout({
  children,
  scene,
  showAvailability = true,
}: {
  children: React.ReactNode;
  scene: keyof typeof editorialCaptions;
  showAvailability?: boolean;
}) {
  const [caption, continuation] = editorialCaptions[scene];
  const path = editorialContext[scene];

  return (
    <main className="auth-public-page auth-split">
      <div className="auth-form-pane">
        <header className="flex w-full shrink-0 items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="FondosEG — ir al inicio"
            className="inline-flex min-h-11 items-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <DashboardLogo size="sm" priority />
          </Link>
        </header>

        <div className="auth-form-flow">
          <div className="relative z-10 w-full max-w-xl">
            {showAvailability && <AuthFormAvailability />}
            {children}
          </div>
        </div>
      </div>

      {/* Cambio de tema en la esquina superior derecha de la pantalla (sobre
          el panel editorial en escritorio). Fuera del panel, que va
          aria-hidden, para que siga siendo accesible. */}
      <div className="auth-theme-toggle">
        <ThemeToggle />
      </div>

      {/* Panel derecho: titular arriba a la izquierda; la foto, en una ventana
          inclinada que sale por la esquina inferior. El logotipo sólo va en
          el panel del formulario: repetirlo aquí duplicaba la marca. */}
      <div className="auth-editorial" aria-hidden="true">
        <div className="auth-editorial-copy">
          <p className="auth-editorial-quote public-enter">
            {caption}<br />{continuation}
          </p>
        </div>

        <div className="auth-editorial-window">
          <div className="auth-editorial-card public-enter public-enter--visual" style={{ '--enter-delay': '220ms' } as React.CSSProperties}>
            <div className="auth-editorial-bar">
              <i /><i /><i />
              <span>{path}</span>
            </div>
            <div className="auth-editorial-photo">
              <Image
                src={`/images/access/${scene}.webp`}
                alt=""
                fill
                sizes="(min-width: 1280px) 760px, (min-width: 860px) 56vw, 92vw"
              />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
