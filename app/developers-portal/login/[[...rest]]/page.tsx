import { SignIn } from '@clerk/nextjs';
import { AuthSplitLayout } from '@/components/auth/auth-split-layout';
import { AuthLegalFooter } from '@/components/auth/auth-legal-footer';

export default function DevelopersPortalLoginPage() {
  return (
    <AuthSplitLayout scene="acceso-developers">
      <div className="auth-screen">
        <SignIn
          path="/developers-portal/login"
          signUpUrl="/developers-portal/register"
          fallbackRedirectUrl="/developer-console"
        />
        <AuthLegalFooter />
      </div>
    </AuthSplitLayout>
  );
}
