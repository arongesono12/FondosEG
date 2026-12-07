'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useClerk } from '@clerk/nextjs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getInitials } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { ThemeToggle } from "@/components/theme-toggle";
import { useTheme } from "@/components/theme-provider";
import { NotchHeader, type NotchItemData } from "@/components/ui/adaptive-notch-navigation-bar";
import { DashboardLogo } from './dashboard-logo';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Search, 
  LayoutDashboard, 
  Send, 
  Users, 
  Wallet, 
  History,
  UserCog,
  LogOut,
  BarChart3,
  Settings,
  AlertTriangle,
  FileText,
  ShieldCheck,
  Moon,
  Sun,
} from '@/components/ui/hugeicons';
import dynamic from 'next/dynamic';
import { NotificationsDropdown } from './notifications-dropdown';
import type { CookieConsentPreferences } from './cookie-consent-modal';
import { getUnreadNotificationCount, getClientUnreadNotificationCount, getAdminUnreadNotificationCount } from '@/modules/notifications/http/client';
import { getAgentBalance } from '@/services/agent';
import { HttpError } from '@/services/http';
import { getRoleLabel, isAdminRole } from '@/lib/roles';
import {
  canAccessDashboardModule,
  getDashboardModuleHref,
  parseDashboardModule,
} from '@/components/dashboard/dashboard-modules';

// Modales secundarios del shell: su código no viaja con la carga inicial. Se
// descargan la primera vez que se abren (ver `useHasOpened`).
const UsersPanel = dynamic(() => import('./users-panel').then((m) => m.UsersPanel), { ssr: false });
const SearchModal = dynamic(() => import('./search-modal').then((m) => m.SearchModal), { ssr: false });
const SettingsModal = dynamic(() => import('./settings-modal').then((m) => m.SettingsModal), { ssr: false });
const SupportModal = dynamic(() => import('./support-modal').then((m) => m.SupportModal), { ssr: false });
const CookieConsentModal = dynamic(() => import('./cookie-consent-modal').then((m) => m.CookieConsentModal), { ssr: false });

/**
 * true desde la primera vez que `open` vale true. Montar el modal sólo a partir
 * de ahí evita descargar su código antes de tiempo; mantenerlo montado después
 * conserva la animación de cierre y el estado interno.
 */
function useHasOpened(open: boolean): boolean {
  const [hasOpened, setHasOpened] = useState(open);
  if (open && !hasOpened) setHasOpened(true);
  return hasOpened;
}

// Intervalo de sondeo del shell cuando la pestaña está visible.
const SHELL_POLL_INTERVAL_MS = 30_000;

/**
 * Ejecuta `task` al montar y cada `intervalMs` mientras la pestaña está
 * visible. Con la pestaña oculta no hace peticiones; al volver, refresca en el
 * acto. Nunca solapa dos ejecuciones. `key` a null lo desactiva; cambiarlo
 * (otro usuario u otro rol) reinicia el ciclo con una carga inmediata.
 */
function useVisiblePolling(task: () => Promise<void>, intervalMs: number, key: string | null) {
  const taskRef = useRef(task);
  taskRef.current = task;

  useEffect(() => {
    if (key === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false;
    let disposed = false;

    const run = async () => {
      if (running || disposed || document.visibilityState !== 'visible') return;
      running = true;
      try {
        await taskRef.current();
      } finally {
        running = false;
      }
    };
    const schedule = () => {
      clearTimeout(timer);
      if (disposed || document.visibilityState !== 'visible') return;
      timer = setTimeout(async () => {
        await run();
        schedule();
      }, intervalMs);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void run().then(schedule);
      } else {
        clearTimeout(timer);
      }
    };

    void run().then(schedule);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [intervalMs, key]);
}

const COOKIE_CONSENT_STORAGE_KEY_PREFIX = 'fondoseg_cookie_consent_v2';
const COOKIE_CONSENT_GLOBAL_STORAGE_KEY = `${COOKIE_CONSENT_STORAGE_KEY_PREFIX}:site`;
const COOKIE_CONSENT_COOKIE_NAME = 'fondoseg_cookie_consent';
const COOKIE_CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 400;

// Controles redondos de las muescas de la cabecera: caben en los 40px de alto
// de la muesca y se leen sobre su fondo (zinc-950 en claro, zinc-200 en oscuro).
const NOTCH_ACTION_CLASSES =
  "relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-600 dark:hover:bg-zinc-300 dark:hover:text-zinc-950 dark:focus-visible:ring-zinc-500";
const NOTCH_BADGE_CLASSES =
  "absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--state-danger)] px-1 text-[10px] font-bold leading-none text-white";

type CookieConsentStatus = 'accepted' | 'rejected' | 'configured';

type StoredCookieConsent = {
  status?: CookieConsentStatus;
  preferences?: Partial<CookieConsentPreferences>;
  updatedAt?: string;
};

function getCookieConsentStorageKey(userId?: string) {
  return `${COOKIE_CONSENT_STORAGE_KEY_PREFIX}:${userId || 'guest'}`;
}

function normalizeStoredCookieConsent(value: StoredCookieConsent | null): {
  status: CookieConsentStatus;
  preferences: CookieConsentPreferences;
} | null {
  if (!value?.status) return null;
  if (!['accepted', 'rejected', 'configured'].includes(value.status)) return null;

  return {
    status: value.status,
    preferences: {
      essential: true,
      preferences: Boolean(value.preferences?.preferences),
    },
  };
}

function readStoredCookieConsent(storageKey?: string) {
  if (typeof window === 'undefined') return null;

  const candidateKeys = [storageKey, COOKIE_CONSENT_GLOBAL_STORAGE_KEY].filter(Boolean) as string[];

  for (const key of candidateKeys) {
    try {
      const storedValue = window.localStorage.getItem(key);
      if (!storedValue) continue;
      const normalized = normalizeStoredCookieConsent(JSON.parse(storedValue) as StoredCookieConsent);
      if (normalized) return normalized;
    } catch {
      // Ignore malformed records and continue with the next persistence source.
    }
  }

  try {
    const cookieValue = document.cookie
      .split('; ')
      .find((entry) => entry.startsWith(`${COOKIE_CONSENT_COOKIE_NAME}=`))
      ?.split('=')
      .slice(1)
      .join('=');

    if (!cookieValue) return null;

    return normalizeStoredCookieConsent(JSON.parse(decodeURIComponent(cookieValue)) as StoredCookieConsent);
  } catch {
    return null;
  }
}

function writeStoredCookieConsent(storageKey: string, consent: {
  status: CookieConsentStatus;
  preferences: CookieConsentPreferences;
}) {
  if (typeof window === 'undefined') return;

  const payload = JSON.stringify({
    ...consent,
    updatedAt: new Date().toISOString(),
  });

  try {
    window.localStorage.setItem(storageKey, payload);
    window.localStorage.setItem(COOKIE_CONSENT_GLOBAL_STORAGE_KEY, payload);
  } catch {
    // Cookie fallback below keeps the consent durable when localStorage is unavailable.
  }

  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${COOKIE_CONSENT_COOKIE_NAME}=${encodeURIComponent(payload)}; Max-Age=${COOKIE_CONSENT_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
  } catch {
    // Some privacy modes may block document.cookie. In that case localStorage is enough.
  }
}

export function DashboardLayoutWrapper({ children }: { children: React.ReactNode }) {
  const { user, setUser } = useAppStore();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signOut } = useClerk();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [cookieConsentOpen, setCookieConsentOpen] = useState(false);
  const [cookiePreferences, setCookiePreferences] = useState<CookieConsentPreferences>({
    essential: true,
    preferences: true,
  });
  const [notificationCount, setNotificationCount] = useState(0);
  const [lowBalance, setLowBalance] = useState(false);
  const [usersPanelOpen, setUsersPanelOpen] = useState(false);
  const usersPanelMounted = useHasOpened(usersPanelOpen);
  const searchMounted = useHasOpened(searchOpen);
  const settingsMounted = useHasOpened(settingsOpen);
  const supportMounted = useHasOpened(supportOpen);
  const cookieConsentMounted = useHasOpened(cookieConsentOpen);
  const [moduleNotice, setModuleNotice] = useState<string | null>(null);

  // «Usuarios conectados» se abre desde una opción del menú de usuario, que
  // desaparece con el menú: al cerrar el panel el foco caería en <body>. Se
  // devuelve al disparador del menú que esté visible (escritorio o móvil).
  const desktopUserMenuRef = useRef<HTMLButtonElement>(null);
  const mobileUserMenuRef = useRef<HTMLButtonElement>(null);
  const getUserMenuTrigger = useCallback(
    () => [desktopUserMenuRef.current, mobileUserMenuRef.current].find((element) => element && element.offsetParent !== null) ?? undefined,
    [],
  );
  
  const requestedModuleValue = searchParams.get('module');
  const requestedModule = parseDashboardModule(requestedModuleValue);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!requestedModuleValue) return;

    if (pathname !== '/dashboard') return;

    if (!requestedModule || !canAccessDashboardModule(requestedModule, user?.role)) {
      setModuleNotice(
        requestedModule
          ? 'No tienes permisos para abrir este módulo.'
          : 'El módulo solicitado no existe.',
      );
      router.replace('/dashboard', { scroll: false });
      return;
    }

    router.replace(getDashboardModuleHref(requestedModule));
  }, [pathname, requestedModule, requestedModuleValue, router, user?.role]);

  useEffect(() => {
    if (!moduleNotice) return;
    const timeout = window.setTimeout(() => setModuleNotice(null), 3600);
    return () => window.clearTimeout(timeout);
  }, [moduleNotice]);

  useEffect(() => {
    if (!mounted || !user?.id) return;

    const storageKey = getCookieConsentStorageKey(user.id);

    const storedConsent = readStoredCookieConsent(storageKey);

    if (!storedConsent) {
      setCookieConsentOpen(true);
      return;
    }

    setCookiePreferences(storedConsent.preferences);
    setCookieConsentOpen(false);
  }, [mounted, user?.id]);

  // Con la cabecera de muescas la carcasa ocupa la ventana entera y el único
  // contenedor desplazable, en todos los tamaños, es `<main>`.
  const scrollMainToTop = useCallback(() => {
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    document.querySelector('main')?.scrollTo({ top: 0 });
  }, [pathname]);

  useVisiblePolling(
    async function loadNotificationCount() {
      if (!user?.id) return;
      try {
        if (isAdminRole(user.role)) {
          const count = await getAdminUnreadNotificationCount();
          setNotificationCount(count);
        } else if (user.role === 'gestor') {
          const count = await getUnreadNotificationCount();
          setNotificationCount(count);
        } else if (user.role === 'cliente') {
          const count = await getClientUnreadNotificationCount();
          setNotificationCount(count);
        }
      } catch (error) {
        if (error instanceof Error && error.message?.includes('Failed to fetch')) return;
        if (!(error instanceof HttpError && error.status === 401)) {
          console.warn('Error loading notification count:', error);
        }
      }
    },
    SHELL_POLL_INTERVAL_MS,
    user?.id ? `${user.id}:${user.role}` : null,
  );

  useEffect(() => {
    if (user?.role !== 'gestor') setLowBalance(false);
  }, [user?.role]);

  useVisiblePolling(
    async function checkLowBalance() {
      if (!user?.id || user.role !== 'gestor') return;
      try {
        const balanceData = await getAgentBalance(user.id);
        const balance = balanceData?.balance || 0;
        setLowBalance(balance < 25000);
      } catch (error) {
        if (error instanceof Error && error.message?.includes('Failed to fetch')) return;
        if (!(error instanceof HttpError && error.status === 401)) {
          console.warn('Error checking balance:', error);
        }
      }
    },
    SHELL_POLL_INTERVAL_MS,
    user?.id && user.role === 'gestor' ? user.id : null,
  );

  const handleSignOut = async () => {
    // Se limpia el estado local antes de que Clerk navegue, para que el shell
    // no repinte con el usuario anterior durante la redirección.
    setUser(null);
    await signOut({ redirectUrl: '/login' });
  };

  const persistCookieConsent = (status: CookieConsentStatus, preferences: CookieConsentPreferences) => {
    setCookiePreferences(preferences);
    setCookieConsentOpen(false);

    if (!mounted || !user?.id) return;

    const storageKey = getCookieConsentStorageKey(user.id);
    writeStoredCookieConsent(storageKey, { status, preferences });
  };
  
  const navItems = isAdminRole(user?.role)
    ? [
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/transfers', label: 'Envíos', icon: Send },
        { href: '/agents', label: 'Gestores', icon: Users },
        { href: '/balance', label: 'Saldos', icon: Wallet },
        { href: '/stats', label: 'Estadísticas', icon: BarChart3 },
        { href: '/history', label: 'Historial', icon: History },
        ...(user?.role === 'superadmin' ? [{ href: '/staff', label: 'Administración', icon: ShieldCheck }] : []),
      ]
    : [
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/transfers', label: 'Enviar', icon: Send },
        { href: '/balance', label: 'Billetera', icon: Wallet },
        { href: '/history', label: 'Actividad', icon: History },
      ];

  const isNavItemActive = (href: string) => pathname === href;

  // Los destinos de la cabecera se identifican por su ruta.
  // Enlaces de texto sin icono (el único que lo conserva es «Documentación»,
  // que aquí no aparece).
  const notchItems: NotchItemData[] = navItems.map(({ href, label }) => ({ id: href, label }));
  const activeNavHref = navItems.find((item) => isNavItemActive(item.href))?.href ?? '';

  // Los elementos de la cabecera son botones y no <Link>: se precargan a mano
  // para que la navegación siga siendo inmediata.
  const navPrefetchKey = navItems.map((item) => item.href).join('|');
  useEffect(() => {
    navPrefetchKey.split('|').forEach((href) => router.prefetch(href));
  }, [navPrefetchKey, router]);

  const handleNavSelect = useCallback((href: string) => {
    if (href === '/dashboard') scrollMainToTop();
    router.push(href);
  }, [router, scrollMainToTop]);

  const isDarkTheme = mounted && resolvedTheme === 'dark';

  // Menú de usuario: el mismo en la muesca de escritorio y en la isla
  // compacta. Cada una pasa su propia ref para que el foco vuelva al
  // disparador visible al cerrar «Usuarios conectados».
  const renderUserMenu = (triggerRef: React.Ref<HTMLButtonElement>, { withThemeItem = false } = {}) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          aria-label="Menú de usuario"
          className="shrink-0 cursor-pointer rounded-full transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100"
        >
          <Avatar className="h-8 w-8 border border-zinc-700 dark:border-zinc-400">
            <AvatarImage src={user?.avatar_url} />
            <AvatarFallback className="bg-brand-gradient text-white font-black text-xs">
              {getInitials(user?.name || 'U')}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[min(calc(100vw-24px),16rem)] rounded-2xl" align="end" sideOffset={10} forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-semibold leading-none">{user?.name}</p>
            <p className="text-xs font-medium text-muted-foreground capitalize">
              {getRoleLabel(user?.role)}
            </p>
          </div>
        </DropdownMenuLabel>
        {user?.role === 'gestor' && lowBalance && (
          <DropdownMenuItem
            className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 cursor-pointer"
            onClick={() => setSupportOpen(true)}
          >
            <AlertTriangle className="mr-2 h-4 w-4 text-amber-500" />
            <span className="text-amber-600 dark:text-amber-400 font-bold text-xs">
              Saldo bajo - Contacte administrador
            </span>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => setSettingsOpen(true)}>
          <Settings className="mr-2 h-4 w-4" />
          <span>Configuración</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push('/profile')}>
          <UserCog className="mr-2 h-4 w-4" />
          <span>Mi Perfil</span>
        </DropdownMenuItem>
        {isAdminRole(user?.role) && (
          <DropdownMenuItem onClick={() => setUsersPanelOpen(true)}>
            <Users className="mr-2 h-4 w-4" />
            <span>Usuarios conectados</span>
          </DropdownMenuItem>
        )}
        {/* En teléfonos el interruptor de tema no cabe en la isla. */}
        {withThemeItem && (
          <DropdownMenuItem className="sm:hidden" onClick={() => setTheme(isDarkTheme ? 'light' : 'dark')}>
            {isDarkTheme ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
            <span>{isDarkTheme ? 'Modo claro' : 'Modo oscuro'}</span>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push('/landing/privacidad')}>
          <ShieldCheck className="mr-2 h-4 w-4" />
          <span>Privacidad</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push('/landing/terminos')}>
          <FileText className="mr-2 h-4 w-4" />
          <span>Términos y condiciones</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut} className="text-rose-500 focus:text-rose-500 focus:bg-rose-500/10">
          <LogOut className="mr-2 h-4 w-4" />
          <span>Cerrar sesión</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const searchButton = (
    <button type="button" onClick={() => setSearchOpen(true)} aria-label="Buscar" className={NOTCH_ACTION_CLASSES}>
      <Search className="h-4 w-4" aria-hidden="true" />
    </button>
  );

  const notificationsButton = (
    <NotificationsDropdown
      notificationCount={notificationCount}
      onCountChange={setNotificationCount}
      triggerClassName={NOTCH_ACTION_CLASSES}
      badgeClassName={NOTCH_BADGE_CLASSES}
    />
  );

  const desktopLogo = (
    <Link href="/dashboard" aria-label="FondosEG dashboard" className="flex h-8.5 items-center" onClick={scrollMainToTop}>
      <DashboardLogo size="sm" iconClassName="h-7 w-7" labelClassName="text-lg text-zinc-50 dark:text-zinc-950" />
    </Link>
  );

  const mobileLogo = (
    <Link href="/dashboard" aria-label="FondosEG dashboard" className="flex h-8.5 items-center" onClick={scrollMainToTop}>
      <DashboardLogo size="sm" iconClassName="h-7 w-7" showLabel={false} />
    </Link>
  );

  const desktopActions = (
    <div className="dashboard-notch-actions flex h-8.5 items-center gap-1.5">
      {searchButton}
      {notificationsButton}
      <ThemeToggle />
      {renderUserMenu(desktopUserMenuRef)}
    </div>
  );

  const mobileActions = (
    <div className="dashboard-notch-actions flex h-8.5 items-center gap-0.5 sm:gap-1.5">
      {searchButton}
      {notificationsButton}
      <ThemeToggle className="hidden sm:inline-flex" />
      {renderUserMenu(mobileUserMenuRef, { withThemeItem: true })}
    </div>
  );

  return (
    <div suppressHydrationWarning className="dashboard-public-page dashboard-notch-frame main-container font-sans">
      {/* Marco de la cabecera de muescas: el fondo del marco es el color de las
          muescas, y la tarjeta interior (bordes redondeados desde `md`) es la
          que se desplaza. Las muescas cuelgan del borde superior de la tarjeta. */}
      <div className="dashboard-shell relative flex flex-col">
        <NotchHeader
          items={notchItems}
          activeId={activeNavHref}
          fallbackLabel="Menú"
          logo={desktopLogo}
          mobileLogo={mobileLogo}
          rightContent={desktopActions}
          mobileRightContent={mobileActions}
          onActiveChange={handleNavSelect}
        />

        {/* Content Area */}
        {/*
          `<main>` es el único contenedor desplazable en todos los tamaños: la
          carcasa mide exactamente el alto de la ventana y las muescas quedan
          fijas arriba. El relleno superior deja sitio a las muescas (lo fija
          `.dashboard-notch-frame .dashboard-main` en dashboard-mobile.css).

          `@container` implica contención de layout: `<main>` pasa a ser el
          bloque contenedor de cualquier `position: fixed` que cuelgue de él y
          crea un contexto de apilamiento. Los modales, cajones y paneles se
          portalean a <body>; un elemento fijo escrito dentro de una página
          del dashboard quedaría anclado aquí y por debajo de la cabecera. Si
          hace falta uno, que se portalee.

          `@container`: las páginas de módulo usan variantes de contenedor
          (`@xl:`, `@4xl:`…) y las tablas se apilan según el ancho del
          contenedor (tables.css), que responde al ancho real de la página.
        */}
        <main className="dashboard-main @container flex-1 min-h-0 overflow-y-auto overscroll-y-contain bg-transparent">
          <div className="mx-auto w-full max-w-360">
            {children}
          </div>
        </main>

        {/* Modals */}
        {moduleNotice && (
          <div className="dashboard-module-notice" role="status" aria-live="polite">
            {moduleNotice}
          </div>
        )}
        {usersPanelMounted && (
          <UsersPanel
            open={usersPanelOpen}
            onClose={() => setUsersPanelOpen(false)}
            getReturnFocusTarget={getUserMenuTrigger}
          />
        )}
        {searchMounted && <SearchModal open={searchOpen} onOpenChange={setSearchOpen} />}
        {settingsMounted && <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />}
        {supportMounted && <SupportModal open={supportOpen} onOpenChange={setSupportOpen} requestType="balance_topup" />}
        {cookieConsentMounted && <CookieConsentModal
          open={cookieConsentOpen}
          initialPreferences={cookiePreferences}
          onAcceptAll={() =>
            persistCookieConsent('accepted', {
              essential: true,
              preferences: true,
            })
          }
          onRejectOptional={() =>
            persistCookieConsent('rejected', {
              essential: true,
              preferences: false,
            })
          }
          onSaveConfiguration={(preferences) => persistCookieConsent('configured', preferences)}
        />}
      </div>
    </div>
  );
}
