import type { Metadata } from 'next';
import { authenticationRobots } from '@/app/lib/site-metadata';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your Small Business Manager workspace.',
  robots: authenticationRobots,
};

export default function LoginLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
