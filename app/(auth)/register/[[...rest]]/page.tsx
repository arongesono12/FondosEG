import { SignUp } from '@clerk/nextjs';

import { AuthLegalFooter } from '@/components/auth/auth-legal-footer';
import { AuthSplitLayout } from '@/components/auth/auth-split-layout';

export default function RegisterPage() {
  return (
    <AuthSplitLayout scene="registro">
      <div className="auth-screen">
        <SignUp
          path="/register"
          signInUrl="/login"
          fallbackRedirectUrl="/dashboard"
        />
        <AuthLegalFooter />
      </div>
    </AuthSplitLayout>
  );
}
