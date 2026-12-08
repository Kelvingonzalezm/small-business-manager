import type { ReactNode } from 'react';

interface PageContainerProps {
  children: ReactNode;
  id?: string;
}

export default function PageContainer({ children, id }: PageContainerProps) {
  return (
    <main
      id={id}
      className="mx-auto w-full max-w-7xl px-5 py-9 sm:px-8 sm:py-12"
    >
      {children}
    </main>
  );
}
