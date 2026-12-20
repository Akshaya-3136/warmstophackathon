import { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, MapPin, Search, ShieldCheck, Clock3, Languages } from 'lucide-react';
import { WeatherStrip } from '../components/WeatherStrip.tsx';
import { FrostCorners, WarmStopLogo } from '../components/WarmStopLogo.tsx';
import type { AppPage, LanguageCode, OrganisationRecord, ShelterRecord } from '../types.ts';
import type { Translations } from '../i18n/translations.ts';

interface HomePageProps {
  t: Translations;
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  shelters: ShelterRecord[];
  organisations: OrganisationRecord[];
  onNavigate: (page: AppPage) => void;
  onSearchJump: (query: { state: string; city: string; q: string }) => void;
  onLocateJump: () => void;
}

const HERO_IMG = '/src/assets/images/hero_winter_mountains_1797671156342.jpg';
const WARMSTAY_IMG = '/src/assets/images/warmstay_shelter_lodge_1797671161021.jpg';
const WARMKIT_IMG = '/src/assets/images/warmkit_folded_essentials_1797671159891.jpg';
const WARMCONNECT_IMG = '/src/assets/images/warmconnect_community_hands_1797671162142.jpg';
const PARTNER_IMG = '/src/assets/images/partner_winter_trees_1797671159929.jpg';

export function HomePage({
  t,
  lang,
  onChangeLang,
  shelters,
  organisations,
  onNavigate,
  onSearchJump,
  onLocateJump,
}: HomePageProps) {
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [query, setQuery] = useState('');

  const states = useMemo(
    () => Array.from(new Set(shelters.map((s) => s.static.state))).sort(),
    [shelters]
  );

  const cities = useMemo(() => {
    const filtered = selectedState
      ? shelters.filter((s) => s.static.state === selectedState)
      : shelters;
    return Array.from(new Set(filtered.map((s) => s.static.city))).sort();
  }, [shelters, selectedState]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchJump({ state: selectedState, city: selectedCity, q: query });
  };

  return (
    <div className="bg-[#F7FAFD]">
      {/* 1. Full-Width Snowy Mountain Hero */}
      <section className="relative overflow-hidden border-b border-[#DCE3EA]">
        <div
          className="absolute inset-0 bg-[#DCEEFF]"
          aria-hidden="true"
        >
          <img
            src={HERO_IMG}
            alt="Snow-covered alpine mountain landscape veiled in soft winter mist"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(247,250,253,0.78) 0%, rgba(220,238,255,0.48) 48%, rgba(247,250,253,0.92) 100%)',
            }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-20 sm:px-6 sm:pt-28 sm:pb-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <h1
              className="font-display text-balance text-5xl font-semibold tracking-tight text-[#183451] sm:text-6xl lg:text-7xl"
              style={{ lineHeight: 1.05 }}
            >
              {t.hero.heading}
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#34495E] sm:text-lg">
              {t.hero.subtitle}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('warmstay')}
                className="winter-cta inline-flex cursor-pointer items-center gap-2 rounded-lg px-6 py-3 text-sm font-medium whitespace-nowrap"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('warmkit')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#A9CBE8] bg-white/85 px-6 py-3 text-sm font-medium text-[#183451] backdrop-blur-sm transition-colors hover:bg-[#DCEEFF] whitespace-nowrap"
              >
                <span>{t.hero.secondaryCta}</span>
              </button>
            </div>

            {/* Quiet inline language selector */}
            <div className="mt-6 flex items-center justify-center gap-4 text-xs text-[#34495E]">
              <Languages className="h-3.5 w-3.5 text-[#416F9D]" />
              {(['en', 'hi', 'te'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`cursor-pointer border-b pb-0.5 transition-colors whitespace-nowrap ${
                    lang === code
                      ? 'border-[#416F9D] font-semibold text-[#183451]'
                      : 'border-transparent hover:border-[#A9CBE8] hover:text-[#183451]'
                  }`}
                >
                  {code === 'en' ? 'English' : code === 'hi' ? 'हिन्दी' : 'తెలుగు'}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Frosted Ice Crystal Location Search Bar */}
          <form
            onSubmit={handleSubmit}
            className="frost-ice-glow relative mx-auto mt-12 max-w-4xl rounded-3xl p-4 sm:p-5"
          >
            <FrostCorners tone="ice" />
            <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label className="sr-only" htmlFor="home-state">State</label>
                <select
                  id="home-state"
                  value={selectedState}
                  onChange={(e) => {
                    setSelectedState(e.target.value);
                    setSelectedCity('');
                  }}
                  className="h-11 w-full rounded-xl border border-[#B8E5F5]/45 bg-white/15 px-3 text-sm font-medium text-white backdrop-blur-sm focus:border-[#B8E5F5] focus:bg-[#183451]/70"
                >
                  <option value="" className="bg-[#183451] text-white">{t.hero.allStates}</option>
                  {states.map((st) => (
                    <option key={st} value={st} className="bg-[#183451] text-white">{st}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="sr-only" htmlFor="home-city">City</label>
                <select
                  id="home-city"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#B8E5F5]/45 bg-white/15 px-3 text-sm font-medium text-white backdrop-blur-sm focus:border-[#B8E5F5] focus:bg-[#183451]/70"
                >
                  <option value="" className="bg-[#183451] text-white">{t.hero.allCities}</option>
                  {cities.map((c) => (
                    <option key={c} value={c} className="bg-[#183451] text-white">{c}</option>
                  ))}
                </select>
              </div>
              <div className="relative sm:col-span-4">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B8E5F5]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.hero.searchPlaceholder}
                  className="h-11 w-full rounded-xl border border-[#B8E5F5]/45 bg-white/15 pl-9 pr-3 text-sm text-white backdrop-blur-sm placeholder:text-[#DCEEFF]/75 focus:border-[#B8E5F5] focus:bg-[#183451]/60"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="h-11 w-full cursor-pointer rounded-xl border border-[#B8E5F5]/80 bg-[#DCEEFF] px-4 text-sm font-semibold text-[#183451] shadow-[0_0_18px_-4px_rgba(184,229,245,0.75)] transition-colors hover:bg-white whitespace-nowrap"
                >
                  {t.hero.searchBtn}
                </button>
              </div>
            </div>

            <div className="relative z-10 mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#DCEEFF]/90">
              <span className="tabular-nums">
                {shelters.length} published shelter records · {states.length} states covered
              </span>
              <button
                type="button"
                onClick={onLocateJump}
                className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#B8E5F5] transition-colors hover:text-white"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>{t.hero.locateBtn}</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Live Open-Meteo Night Temperatures & Cold-Wave Alert Strip */}
      <WeatherStrip
        onSelectCity={(state, city) => onSearchJump({ state, city, q: '' })}
      />

      {/* 3. Core Modules: WarmStay, WarmKit, WarmConnect */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* WarmStay */}
          <article className="frost-card flex flex-col overflow-hidden rounded-2xl">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#DCEEFF]">
              <img
                src={WARMSTAY_IMG}
                alt="Welcoming winter community shelter pavilion illuminated softly from within"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <p className="text-xs font-medium text-[#416F9D]">01 · Overnight & Warming Spaces</p>
              <h2 className="font-display mt-2 text-3xl font-semibold text-[#183451]">
                {t.home.warmstayTitle}
              </h2>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-[#34495E]">
                {t.home.warmstayBody}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('warmstay')}
                className="mt-6 inline-flex w-fit cursor-pointer items-center gap-1.5 text-sm font-medium text-[#416F9D] hover:text-[#183451]"
              >
                <span>{t.home.warmstayCta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </article>

          {/* WarmKit */}
          <article className="frost-card flex flex-col overflow-hidden rounded-2xl">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#DCEEFF]">
              <img
                src={WARMKIT_IMG}
                alt="Neatly folded stacks of warm woolen blankets, knit sweaters, gloves, and winter socks"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <p className="text-xs font-medium text-[#416F9D]">02 · Blankets & Winter Clothing</p>
              <h2 className="font-display mt-2 text-3xl font-semibold text-[#183451]">
                {t.home.warmkitTitle}
              </h2>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-[#34495E]">
                {t.home.warmkitBody}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('warmkit')}
                className="mt-6 inline-flex w-fit cursor-pointer items-center gap-1.5 text-sm font-medium text-[#416F9D] hover:text-[#183451]"
              >
                <span>{t.home.warmkitCta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </article>

          {/* WarmConnect */}
          <article className="frost-card flex flex-col overflow-hidden rounded-2xl">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#DCEEFF]">
              <img
                src={WARMCONNECT_IMG}
                alt="Hands thoughtfully folding a pale blue and cream knitted winter shawl"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <p className="text-xs font-medium text-[#416F9D]">03 · English · हिन्दी · తెలుగు</p>
              <h2 className="font-display mt-2 text-3xl font-semibold text-[#183451]">
                {t.home.warmconnectTitle}
              </h2>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-[#34495E]">
                {t.home.warmconnectBody}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('warmconnect')}
                className="mt-6 inline-flex w-fit cursor-pointer items-center gap-1.5 text-sm font-medium text-[#416F9D] hover:text-[#183451]"
              >
                <span>{t.home.warmconnectCta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* 4. Type A vs Type B Honest Data Architecture */}
      <section className="winter-gradient border-y border-[#DCE3EA] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-4xl font-semibold text-[#183451] sm:text-5xl">
              {t.home.trustTitle}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#34495E]">
              {t.home.trustSubtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="frost-panel rounded-2xl p-7">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCEEFF] text-[#183451]">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <h3 className="font-display text-2xl font-semibold text-[#183451]">
                  {t.home.typeATitle}
                </h3>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#34495E]">
                {t.home.typeABody}
              </p>
            </div>

            <div className="frost-panel rounded-2xl p-7">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5E5D0] text-[#183451]">
                  <Clock3 className="h-5 w-5" />
                </span>
                <h3 className="font-display text-2xl font-semibold text-[#183451]">
                  {t.home.typeBTitle}
                </h3>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#34495E]">
                {t.home.typeBBody}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. How WarmStop Works */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="font-display text-4xl font-semibold text-[#183451]">
          {t.home.howTitle}
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[#DCE3EA] pt-10 md:grid-cols-3">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#183451]">
              {t.home.howStep1Title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#34495E]">
              {t.home.howStep1Body}
            </p>
          </div>
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#183451]">
              {t.home.howStep2Title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#34495E]">
              {t.home.howStep2Body}
            </p>
          </div>
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#183451]">
              {t.home.howStep3Title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#34495E]">
              {t.home.howStep3Body}
            </p>
          </div>
        </div>
      </section>

      {/* 6. Published Organisations Section */}
      <section className="border-t border-[#DCE3EA] bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-4xl font-semibold text-[#183451]">
                {t.home.orgsTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#34495E]">
                {t.home.orgsSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('warmkit')}
              className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[#416F9D] hover:text-[#183451]"
            >
              <span>View full directory</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {organisations.slice(0, 4).map((org) => (
              <div
                key={org.id}
                className="flex flex-col justify-between rounded-2xl border border-[#DCE3EA] bg-[#F7FAFD] p-6"
              >
                <div>
                  <p className="text-xs text-[#416F9D]">
                    {t.status[org.verificationStatus]} · {org.city}, {org.state}
                  </p>
                  <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#183451]">
                    {org.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#34495E]">
                    {org.publishedWinterActivity}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EA] pt-4 text-xs text-[#34495E]">
                  <span>{org.phone || org.email || org.address}</span>
                  {org.sourceUrl.startsWith('http') && (
                    <a
                      href={org.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#416F9D] hover:text-[#183451]"
                    >
                      <span>Source</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Partner CTA Banner */}
      <section className="relative overflow-hidden border-t border-[#DCE3EA] py-16 sm:py-24">
        <img
          src={PARTNER_IMG}
          alt="Minimalist snow-dusted pine treetops under calm pale icy sky"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(247,250,253,0.72) 0%, rgba(220,238,255,0.58) 100%)',
          }}
        />
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="frost-ice-banner relative overflow-hidden rounded-3xl px-6 py-12 text-center sm:px-12 sm:py-16">
            <FrostCorners tone="ice" />
            <div className="relative z-10">
              <div className="mb-5 inline-flex items-center justify-center">
                <WarmStopLogo size={38} variant="dark" />
              </div>
              <h2 className="font-display text-4xl font-semibold text-white sm:text-5xl">
                {t.home.partnerTitle}
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#DCEEFF]">
                {t.home.partnerBody}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('partner')}
                className="mt-8 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#B8E5F5]/80 bg-[#DCEEFF] px-6 py-3 text-sm font-semibold text-[#183451] transition-colors hover:bg-white"
              >
                <span>{t.home.partnerCta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
