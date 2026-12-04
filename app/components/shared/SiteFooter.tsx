interface SiteFooterProps {
  userName: string;
  description: string;
}

export default function SiteFooter({ userName, description }: SiteFooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-5 py-5 text-sm text-slate-500 sm:px-8">
        Small Business Manager &middot; {description} for {userName}
      </div>
    </footer>
  );
}
