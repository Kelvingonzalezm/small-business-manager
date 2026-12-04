import type { ReactNode } from 'react';
import Link from 'next/link';

interface SiteHeaderProps {
  subtitle: string;
  brandHref?: string;
  children: ReactNode;
}

export default function SiteHeader({
  subtitle,
  brandHref = '/',
  children,
}: SiteHeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href={brandHref}
            className="text-xl font-bold tracking-tight text-[#16324F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
          >
            Small Business Manager
          </Link>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          {children}
        </div>
      </div>
    </header>
  );
}
