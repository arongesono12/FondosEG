import { SignUp } from '@clerk/nextjs';
import { AuthSplitLayout } from '@/components/auth/auth-split-layout';
import { AuthLegalFooter } from '@/components/auth/auth-legal-footer';

export default function DevelopersPortalRegisterPage() {
  return (
    <AuthSplitLayout scene="registro-developers">
      <div className="auth-screen">
        <SignUp
          path="/developers-portal/register"
          signInUrl="/developers-portal/login"
          fallbackRedirectUrl="/developer-console"
        />
        <AuthLegalFooter />
      </div>
    </AuthSplitLayout>
  );
}
