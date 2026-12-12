import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { ClerkProvider } from "@clerk/nextjs";
import { esES } from "@clerk/localizations";
import { brandAssets } from "@/lib/brand";
import { clerkAppearance } from "@/lib/clerk-appearance";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "./globals.css";

import { ThemeProvider, themeScript } from "@/components/theme-provider";

export const metadata: Metadata = {
  title: "FondosEG - Gestión de Envíos de Dinero",
  description: "Plataforma profesional para gestionar envíos de dinero entre personas a través de gestores",
  manifest: `${brandAssets}/site.webmanifest?v=wallet2`,
  icons: {
    icon: [
      // La pestaña es del navegador: sigue el tema del sistema, no el de la app.
      { url: `${brandAssets}/favicon-light.png`, type: "image/png", sizes: "96x96", media: "(prefers-color-scheme: light)" },
      { url: `${brandAssets}/favicon-dark.png`, type: "image/png", sizes: "96x96", media: "(prefers-color-scheme: dark)" },
    ],
    apple: [{ url: `${brandAssets}/apple-touch-icon.png?v=wallet2`, sizes: "180x180" }],
  },
};

// `viewportFit: cover` es lo que activa los `env(safe-area-inset-*)` del CSS:
// sin él evalúan a 0px y el notch/home indicator tapan el contenido.
// `resizes-content` hace que `100dvh` y los elementos fijos se encojan al abrir
// el teclado virtual, que es lo que asume todo el shell móvil y los modales.
// No se fija `maximumScale` ni `userScalable`: bloquear el zoom rompe accesibilidad.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <Script id="fondoseg-theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
      </head>
      {/* `ClerkProvider` va DENTRO de <body>, no envolviendo <html>. */}
      <body suppressHydrationWarning className="font-sans antialiased">
        <ClerkProvider
          localization={esES}
          // Sin esto, cualquier redirección iniciada por Clerk lleva a su
          // página alojada en accounts.dev en lugar de a las pantallas propias.
          signInUrl="/login"
          signUpUrl="/register"
          appearance={clerkAppearance}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange={false}
          >
            {children}
          </ThemeProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
