import { AuthSplitLayout } from '@/components/auth/auth-split-layout';

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <AuthSplitLayout scene="alta" showAvailability={false}>{children}</AuthSplitLayout>;
}
