import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { Snowfall } from './components/Snowfall.tsx';
import { WarmStopLogo } from './components/WarmStopLogo.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { WarmStayPage } from './pages/WarmStayPage.tsx';
import { WarmKitPage } from './pages/WarmKitPage.tsx';
import { WarmConnectPage } from './pages/WarmConnectPage.tsx';
import { PartnerPage } from './pages/PartnerPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { TRANSLATIONS } from './i18n/translations.ts';
import {
  clearAuthSession,
  fetchSnapshot,
  getStoredUser,
  loadCachedSnapshot,
  saveCachedSnapshot,
} from './lib/api.ts';
import type { AppPage, AuthUser, LanguageCode, WarmStopSnapshot } from './types.ts';

export default function App() {
  const [page, setPage] = useState<AppPage>('home');
  const [lang, setLang] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem('warmstop_lang');
      return saved === 'hi' || saved === 'te' ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [snapshot, setSnapshot] = useState<WarmStopSnapshot | null>(() => loadCachedSnapshot());
  const [loadError, setLoadError] = useState<string>('');
  const [searchJump, setSearchJump] = useState<{ state: string; city: string; q: string } | null>(
    null
  );
  const [autoLocate, setAutoLocate] = useState(false);

  const t = TRANSLATIONS[lang];

  const handleChangeLang = (next: LanguageCode) => {
    setLang(next);
    try {
      localStorage.setItem('warmstop_lang', next);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    fetchSnapshot()
      .then((data) => {
        if (active) setSnapshot(data);
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Unable to connect to WarmStop API.');
        }
      });

    // Real-time Server-Sent Events connection
    const events = new EventSource('/api/events');
    events.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed?.snapshot && active) {
          const nextSnap = parsed.snapshot as WarmStopSnapshot;
          saveCachedSnapshot(nextSnap);
          setSnapshot(nextSnap);
          setLoadError('');
        }
      } catch {
        // ignore ping/parse errors
      }
    };
    return () => {
      active = false;
      events.close();
    };
  }, []);

  const navigate = (next: AppPage) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = () => {
    clearAuthSession();
    setUser(null);
    navigate('home');
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-[#F7FAFD] text-[#34495E]">
      <Snowfall intensity={36} />
      <Navbar page={page} onNavigate={navigate} t={t} user={user} />

      <main className="relative z-10 flex-1">
        {loadError && !snapshot && (
          <div className="mx-auto max-w-3xl px-4 py-16 text-center">
            <p className="rounded-xl border border-[#DCE3EA] bg-white p-6 text-sm text-[#183451]">
              {loadError}
            </p>
          </div>
        )}

        {!snapshot && !loadError && (
          <div className="mx-auto max-w-6xl px-4 py-24 text-center text-sm text-[#416F9D]">
            Loading WarmStop network…
          </div>
        )}

        {snapshot && page === 'home' && (
          <HomePage
            t={t}
            lang={lang}
            onChangeLang={handleChangeLang}
            shelters={snapshot.shelters}
            organisations={snapshot.organisations}
            onNavigate={navigate}
            onSearchJump={(q) => {
              setSearchJump(q);
              navigate('warmstay');
            }}
            onLocateJump={() => {
              setAutoLocate(true);
              navigate('warmstay');
            }}
          />
        )}

        {snapshot && page === 'warmstay' && (
          <WarmStayPage
            t={t}
            lang={lang}
            shelters={snapshot.shelters}
            stateStatistics={snapshot.stateStatistics}
            communityReports={snapshot.communityReports || []}
            initialSearch={searchJump}
            autoLocate={autoLocate}
            onClearAutoLocate={() => setAutoLocate(false)}
          />
        )}

        {snapshot && page === 'warmkit' && (
          <WarmKitPage
            t={t}
            essentials={snapshot.essentials}
            organisations={snapshot.organisations}
          />
        )}

        {snapshot && page === 'warmconnect' && (
          <WarmConnectPage t={t} lang={lang} onChangeLang={handleChangeLang} />
        )}

        {snapshot && page === 'partner' && (
          <PartnerPage t={t} pilotFeedback={snapshot.pilotFeedback || []} />
        )}

        {page === 'auth' && (
          <AuthPage
            onSignedIn={(signedUser) => {
              setUser(signedUser);
              navigate('dashboard');
            }}
          />
        )}

        {snapshot && page === 'dashboard' && user && (
          <DashboardPage
            user={user}
            t={t}
            snapshot={snapshot}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      <footer className="relative z-10 border-t border-[#DCE3EA] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
            <div className="max-w-md">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="inline-flex cursor-pointer items-center gap-2.5 transition-opacity hover:opacity-85"
              >
                <WarmStopLogo size={30} variant="light" />
                <span className="font-display text-2xl font-bold text-[#183451]">WarmStop</span>
              </button>
              <p className="mt-2.5 text-xs leading-relaxed text-[#34495E]">
                {t.footer.honestyNote}
              </p>
            </div>
            <div className="flex flex-wrap gap-6 text-xs font-medium text-[#34495E]">
              <button type="button" onClick={() => navigate('home')} className="cursor-pointer hover:text-[#183451]">
                {t.nav.home}
              </button>
              <button type="button" onClick={() => navigate('warmstay')} className="cursor-pointer hover:text-[#183451]">
                {t.nav.warmstay}
              </button>
              <button type="button" onClick={() => navigate('warmkit')} className="cursor-pointer hover:text-[#183451]">
                {t.nav.warmkit}
              </button>
              <button type="button" onClick={() => navigate('warmconnect')} className="cursor-pointer hover:text-[#183451]">
                {t.nav.warmconnect}
              </button>
              <button type="button" onClick={() => navigate('partner')} className="cursor-pointer hover:text-[#183451]">
                {t.nav.partner}
              </button>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#DCE3EA] pt-6 text-xs text-[#34495E]">
            <span>{t.footer.rights}</span>
            <PWAInstallButton />
          </div>
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
}
