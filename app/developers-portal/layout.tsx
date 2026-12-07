import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Portal de desarrolladores | FondosEG',
  description: 'Integra cobros, envíos y webhooks en tus aplicaciones con FondosEG.',
};

export default function DevelopersPortalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
