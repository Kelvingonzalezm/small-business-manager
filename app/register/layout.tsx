import type { Metadata } from 'next';
import { authenticationRobots } from '@/app/lib/site-metadata';

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create a Small Business Manager account.',
  robots: authenticationRobots,
};

export default function RegisterLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
