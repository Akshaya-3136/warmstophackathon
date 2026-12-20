import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppPage, AuthUser } from '../types.ts';
import type { Translations } from '../i18n/translations.ts';
import { WarmStopLogo } from './WarmStopLogo.tsx';

interface NavbarProps {
  page: AppPage;
  onNavigate: (page: AppPage) => void;
  t: Translations;
  user: AuthUser | null;
}

export function Navbar({ page, onNavigate, t, user }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: AppPage; label: string }> = [
    { id: 'home', label: t.nav.home },
    { id: 'warmstay', label: t.nav.warmstay },
    { id: 'warmkit', label: t.nav.warmkit },
    { id: 'warmconnect', label: t.nav.warmconnect },
    { id: 'partner', label: t.nav.partner },
  ];

  const handleSelect = (target: AppPage) => {
    setMobileOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCE3EA]/80 bg-[#F7FAFD]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand mark + display wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="inline-flex cursor-pointer items-center gap-2.5 whitespace-nowrap shrink-0 transition-opacity hover:opacity-85"
        >
          <WarmStopLogo size={34} variant="light" />
          <span className="font-display text-2xl font-bold tracking-tight text-[#183451]">
            WarmStop
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#34495E]"
        >
          {navItems.map((item) => {
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                  active
                    ? 'border-[#416F9D] text-[#183451] font-semibold'
                    : 'border-transparent hover:border-[#A9CBE8] hover:text-[#183451]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect(user ? 'dashboard' : 'auth')}
            className="winter-cta hidden sm:inline-flex cursor-pointer items-center justify-center rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0"
          >
            {user ? t.nav.dashboard : t.nav.signIn}
          </button>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#DCE3EA] bg-white text-[#183451] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#DCE3EA] bg-[#F7FAFD] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full cursor-pointer rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  page === item.id
                    ? 'bg-[#DCEEFF] text-[#183451]'
                    : 'text-[#34495E] hover:bg-[#DCEEFF]/60'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleSelect(user ? 'dashboard' : 'auth')}
              className="winter-cta mt-2 w-full cursor-pointer rounded-lg px-4 py-2.5 text-center text-sm font-medium"
            >
              {user ? t.nav.dashboard : t.nav.signIn}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
