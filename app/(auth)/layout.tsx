import { redirect } from 'next/navigation';
import { ServiceUnavailableScreen } from '@/components/layout/service-unavailable-screen';
import { getOptionalAuthState } from '@/lib/server/authz';

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, serviceUnavailable, needsOnboarding } = await getOptionalAuthState();

  if (serviceUnavailable) {
    return <ServiceUnavailableScreen retryHref="/login" />;
  }

  // Ya autenticado en Clerk pero sin perfil interno. Sin este caso el usuario
  // volvería a ver el formulario de acceso justo después de entrar con Google,
  // como si el login no hubiera funcionado.
  if (needsOnboarding) {
    redirect('/onboarding');
  }

  if (user) {
    redirect('/dashboard');
  }

  return children;
}
