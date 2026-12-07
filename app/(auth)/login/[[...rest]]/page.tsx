import { SignIn } from '@clerk/nextjs';

import { AuthLegalFooter } from '@/components/auth/auth-legal-footer';
import { AuthSplitLayout } from '@/components/auth/auth-split-layout';

export default function LoginPage() {
  return (
    <AuthSplitLayout scene="login">
      <div className="auth-screen">
        <SignIn
          path="/login"
          signUpUrl="/register"
          fallbackRedirectUrl="/dashboard"
        />
        <AuthLegalFooter />
      </div>
    </AuthSplitLayout>
  );
}
