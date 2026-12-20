import { useEffect, useMemo, useState } from 'react';
import {
  Clock3,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  Search,
  ShieldCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ShelterMap } from '../components/ShelterMap.tsx';
import { WeatherStrip } from '../components/WeatherStrip.tsx';
import { apiRequest, fetchAwsDemoShelter, formatTimestamp, haversineKm } from '../lib/api.ts';
import type { AwsDemoShelterResponse } from '../lib/api.ts';
import { extractDialablePhone, isSpeechSupported, speakText, stopSpeech } from '../lib/speech.ts';
import type {
  CommunityReportRecord,
  CommunityReportStatus,
  LanguageCode,
  ShelterCategory,
  ShelterRecord,
  StateStatisticRecord,
} from '../types.ts';
import type { Translations } from '../i18n/translations.ts';

interface WarmStayPageProps {
  t: Translations;
  lang: LanguageCode;
  shelters: ShelterRecord[];
  stateStatistics: StateStatisticRecord[];
  communityReports: CommunityReportRecord[];
  initialSearch?: { state: string; city: string; q: string } | null;
  autoLocate?: boolean;
  onClearAutoLocate?: () => void;
}

export function WarmStayPage({
  t,
  lang,
  shelters,
  stateStatistics,
  communityReports,
  initialSearch,
  autoLocate,
  onClearAutoLocate,
}: WarmStayPageProps) {
  const [selectedState, setSelectedState] = useState(initialSearch?.state || '');
  const [selectedCity, setSelectedCity] = useState(initialSearch?.city || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [bookableOnly, setBookableOnly] = useState(false);
  const [query, setQuery] = useState(initialSearch?.q || '');
  const [activeShelter, setActiveShelter] = useState<ShelterRecord | null>(null);
  const [awsShelter, setAwsShelter] = useState<AwsDemoShelterResponse['shelter']>(null);

  // Geolocation state
  const [locating, setLocating] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [detectedPlace, setDetectedPlace] = useState<string>('');
  const [geoError, setGeoError] = useState<string>('');

  // Reservation modal state
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guests, setGuests] = useState(1);
  const [checkInDate, setCheckInDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reserveBusy, setReserveBusy] = useState(false);
  const [reserveError, setReserveError] = useState('');
  const [reserveSuccess, setReserveSuccess] = useState<{ code: string; qrDataUrl: string } | null>(null);
  const [speaking, setSpeaking] = useState(false);

  // Community crowd-verified report state (auto-expires after 3h)
  const [reportStatus, setReportStatus] = useState<CommunityReportStatus>('beds_available');
  const [reportBeds, setReportBeds] = useState('');
  const [reportName, setReportName] = useState('');
  const [reportNote, setReportNote] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportMsg, setReportMsg] = useState('');
  const [reportErr, setReportErr] = useState('');

  useEffect(() => {
    let cancelled = false;

    fetchAwsDemoShelter()
      .then((data) => {
        if (!cancelled && data.demoOnly) {
          setAwsShelter(data.shelter);
        }
      })
      .catch((error) => {
        console.error('AWS demo shelter load failed:', error);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (initialSearch) {
      setSelectedState(initialSearch.state);
      setSelectedCity(initialSearch.city);
      setQuery(initialSearch.q);
    }
  }, [initialSearch]);

  const handleDetectLocation = () => {
    setGeoError('');
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by this browser. Please select your state and city manually.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}&zoom=10`
          );
          if (resp.ok) {
            const data = await resp.json();
            const city =
              data?.address?.city ||
              data?.address?.town ||
              data?.address?.county ||
              '';
            const state = data?.address?.state || '';
            setDetectedPlace([city, state].filter(Boolean).join(', '));
          }
        } catch {
          // Geocoding optional — coordinates still sort results
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setGeoError('Location permission declined. Use the state and city menus below to browse shelters.');
      },
      { enableHighAccuracy: false, timeout: 9000 }
    );
  };

  useEffect(() => {
    if (autoLocate) {
      handleDetectLocation();
      onClearAutoLocate?.();
    }
  }, [autoLocate, onClearAutoLocate]);

  // Keep active shelter fresh when real-time SSE snapshot arrives
  useEffect(() => {
    if (!activeShelter) return;
    const latest = shelters.find((s) => s.static.id === activeShelter.static.id);
    if (latest) setActiveShelter(latest);
  }, [shelters, activeShelter]);

  const states = useMemo(
    () => Array.from(new Set(shelters.map((s) => s.static.state))).sort(),
    [shelters]
  );

  const cities = useMemo(() => {
    const base = selectedState
      ? shelters.filter((s) => s.static.state === selectedState)
      : shelters;
    return Array.from(new Set(base.map((s) => s.static.city))).sort();
  }, [shelters, selectedState]);

  const filteredShelters = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = shelters.filter((s) => {
      if (s.static.verificationStatus === 'rejected') return false;
      if (selectedState && s.static.state !== selectedState) return false;
      if (selectedCity && s.static.city !== selectedCity) return false;
      if (selectedCategory && s.static.category !== selectedCategory) return false;
      if (bookableOnly && !s.static.supportsReservations) return false;
      if (q) {
        const hay = `${s.static.name} ${s.static.address} ${s.static.area} ${s.static.city} ${s.static.state} ${s.static.organisationName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (userCoords) {
      return [...list].sort((a, b) => {
        const da =
          a.static.latitude !== null && a.static.longitude !== null
            ? haversineKm(userCoords.lat, userCoords.lng, a.static.latitude, a.static.longitude)
            : 99999;
        const db =
          b.static.latitude !== null && b.static.longitude !== null
            ? haversineKm(userCoords.lat, userCoords.lng, b.static.latitude, b.static.longitude)
            : 99999;
        return da - db;
      });
    }
    return list;
  }, [shelters, selectedState, selectedCity, selectedCategory, bookableOnly, query, userCoords]);

  const matchingStat = useMemo(
    () => stateStatistics.find((st) => st.state === selectedState),
    [stateStatistics, selectedState]
  );

  const handleReserve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShelter) return;
    setReserveError('');
    setReserveSuccess(null);
    setReserveBusy(true);
    try {
      const res = await apiRequest<{
        reservation: { confirmationCode: string };
        qrDataUrl: string;
      }>('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          shelterId: activeShelter.static.id,
          guestName,
          phone: guestPhone,
          guests,
          checkInDate,
        }),
      });
      setReserveSuccess({
        code: res.reservation.confirmationCode,
        qrDataUrl: res.qrDataUrl,
      });
      setGuestName('');
      setGuestPhone('');
      setGuests(1);
    } catch (err) {
      setReserveError(err instanceof Error ? err.message : 'Unable to submit reservation.');
    } finally {
      setReserveBusy(false);
    }
  };

  const formatExpiry = (iso: string): string => {
    const mins = Math.max(1, Math.round((new Date(iso).getTime() - Date.now()) / 60000));
    if (mins < 60) return `expires in ${mins}m`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `expires in ${hrs}h ${rem}m` : `expires in ${hrs}h`;
  };

  const reportStatusLabel: Record<CommunityReportStatus, string> = {
    beds_available: 'Beds available',
    full: 'Full tonight',
    closed: 'Closed',
  };

  const latestReportByShelter = useMemo(() => {
    const map = new Map<string, CommunityReportRecord>();
    const nowMs = Date.now();
    for (const r of communityReports || []) {
      if (new Date(r.expiresAt).getTime() <= nowMs) continue;
      if (!map.has(r.shelterId)) map.set(r.shelterId, r);
    }
    return map;
  }, [communityReports]);

  const activeShelterReports = useMemo(() => {
    if (!activeShelter) return [];
    const nowMs = Date.now();
    return (communityReports || []).filter(
      (r) => r.shelterId === activeShelter.static.id && new Date(r.expiresAt).getTime() > nowMs
    );
  }, [activeShelter, communityReports]);

  const handleSubmitCommunityReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShelter) return;
    setReportBusy(true);
    setReportErr('');
    setReportMsg('');
    try {
      await apiRequest(`/api/shelters/${encodeURIComponent(activeShelter.static.id)}/community-report`, {
        method: 'POST',
        body: JSON.stringify({
          status: reportStatus,
          estimatedBeds: reportStatus === 'beds_available' && reportBeds !== '' ? Number(reportBeds) : null,
          reporterName: reportName,
          note: reportNote,
        }),
      });
      setReportMsg('Thank you — your unverified community report is live for 3 hours.');
      setReportBeds('');
      setReportNote('');
    } catch (err) {
      setReportErr(err instanceof Error ? err.message : 'Unable to save community report.');
    } finally {
      setReportBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-semibold text-[#183451] sm:text-5xl">
            {t.warmstay.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#34495E] sm:text-base">
            {t.warmstay.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDetectLocation}
          disabled={locating}
          className="winter-cta inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium disabled:opacity-60 whitespace-nowrap"
        >
          <MapPin className="h-4 w-4" />
          <span>{locating ? t.warmstay.detecting : t.warmstay.detectLocation}</span>
        </button>
      </div>

      {awsShelter && (
        <div className="mt-6 rounded-2xl border border-[#A9CBE8] bg-[#DCEEFF]/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#183451]">
              AWS DynamoDB Demo Shelter
            </h2>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              DEMO ONLY — NOT BOOKABLE
            </span>
          </div>
          <p className="mt-3 font-medium text-[#183451]">
            {awsShelter.shelterName}
          </p>
          <p className="mt-1 text-sm text-[#34495E]">
            {awsShelter.city}, {awsShelter.state}
          </p>
          <p className="mt-3 text-sm text-[#34495E]">
            Available beds: {awsShelter.availableBeds} / {awsShelter.totalBeds}
          </p>
          <p className="mt-1 text-xs text-[#416F9D]">
            Data source: Amazon DynamoDB
          </p>
        </div>
      )}

      {(detectedPlace || geoError) && (
        <div className="mt-4 rounded-xl border border-[#A9CBE8] bg-[#DCEEFF]/60 px-4 py-2.5 text-xs text-[#183451]">
          {detectedPlace
            ? `Detected location: ${detectedPlace} — results sorted by approximate distance.`
            : geoError}
        </div>
      )}

      {/* Live Open-Meteo Temperatures (click any city to filter) */}
      <div className="mt-6">
        <WeatherStrip
          compact
          selectedCity={selectedCity}
          onSelectCity={(st, c) => {
            setSelectedState(st);
            setSelectedCity(c);
          }}
        />
      </div>

      {/* Filter Toolbar */}
      <div className="frost-panel mt-6 rounded-2xl p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-3">
            <select
              aria-label="Filter by state"
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                setSelectedCity('');
              }}
              className="h-10 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm text-[#183451]"
            >
              <option value="">{t.hero.allStates}</option>
              {states.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <select
              aria-label="Filter by city"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm text-[#183451]"
            >
              <option value="">{t.hero.allCities}</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm text-[#183451]"
            >
              <option value="">{t.warmstay.allCategories}</option>
              {(Object.keys(t.categories) as ShelterCategory[]).map((cat) => (
                <option key={cat} value={cat}>{t.categories[cat]}</option>
              ))}
            </select>
          </div>
          <div className="relative sm:col-span-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#416F9D]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.hero.searchPlaceholder}
              className="h-10 w-full rounded-lg border border-[#DCE3EA] bg-white pl-9 pr-3 text-sm text-[#183451]"
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#34495E]">
          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#183451]">
            <input
              type="checkbox"
              checked={bookableOnly}
              onChange={(e) => setBookableOnly(e.target.checked)}
            />
            <span>Online booking available only</span>
          </label>
          <div className="flex items-center gap-4">
            <span className="tabular-nums">Showing {filteredShelters.length} records</span>
            {(selectedState || selectedCity || selectedCategory || bookableOnly || query) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedState('');
                  setSelectedCity('');
                  setSelectedCategory('');
                  setBookableOnly(false);
                  setQuery('');
                }}
                className="cursor-pointer font-medium text-[#416F9D] hover:text-[#183451]"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* State-level Aggregate Reference Note */}
      {matchingStat && (
        <div className="mt-5 rounded-xl border border-[#DCE3EA] bg-white p-4 text-xs leading-relaxed text-[#34495E]">
          <strong className="text-[#183451]">{matchingStat.state} source context:</strong>{' '}
          {matchingStat.publishedSummary} {matchingStat.note}{' '}
          <a
            href={matchingStat.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#416F9D] hover:text-[#183451]"
          >
            <span>{matchingStat.sourceName}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}

      {/* Real Interactive Leaflet Map */}
      <div className="mt-6">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#34495E]">
          <span className="font-medium text-[#183451]">{t.warmstay.mapTitle}</span>
          <span>{t.warmstay.mapNote}</span>
        </div>
        <ShelterMap
          shelters={filteredShelters}
          selectedId={activeShelter?.static.id || null}
          userCoords={userCoords}
          onSelectShelter={(sh) => {
            setReserveError('');
            setReserveSuccess(null);
            setActiveShelter(sh);
          }}
        />
      </div>

      {/* Shelter Results Grid */}
      {filteredShelters.length === 0 ? (
        <div className="frost-card mt-8 rounded-2xl p-10 text-center">
          <h3 className="font-display text-2xl font-semibold text-[#183451]">
            {t.warmstay.emptyState}
          </h3>
          <p className="mt-2 text-sm text-[#34495E]">{t.warmstay.emptyHelper}</p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredShelters.map((shelter) => {
            const dist =
              userCoords && shelter.static.latitude !== null && shelter.static.longitude !== null
                ? haversineKm(
                    userCoords.lat,
                    userCoords.lng,
                    shelter.static.latitude,
                    shelter.static.longitude
                  )
                : null;
            return (
              <article
                key={shelter.static.id}
                className="frost-card flex flex-col justify-between rounded-2xl p-6"
              >
                <div>
                  {/* Quiet inline metadata (Zero-Pill Discipline) */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#416F9D]">
                    <span className="font-medium">
                      {t.categories[shelter.static.category]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#183451] font-medium">
                      {t.status[shelter.static.verificationStatus]}
                    </span>
                    {dist !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-[#34495E]">
                          {dist.toFixed(1)} km away
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="font-display mt-2 text-2xl font-semibold leading-snug text-[#183451]">
                    {shelter.static.name}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#34495E]">
                    {shelter.static.address}, {shelter.static.city}, {shelter.static.state}
                  </p>
                  <p className="mt-1 text-xs text-[#34495E]/85">
                    {shelter.static.openingHours}
                    {shelter.static.helpline ? ` · ${shelter.static.helpline}` : ''}
                  </p>

                  {/* Distinct Type B Live Status Band */}
                  <div className="mt-4 rounded-xl border border-[#DCE3EA] bg-[#F7FAFD] px-4 py-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#183451]">
                        <Clock3 className="h-3.5 w-3.5 text-[#416F9D]" />
                        {shelter.live.availableBeds !== null
                          ? `${t.warmstay.bedsAvailable}: ${shelter.live.availableBeds}`
                          : t.confidence[shelter.live.confidence]}
                      </span>
                      <span className="font-mono tabular-nums text-[#34495E]">
                        {shelter.live.updatedAt
                          ? formatTimestamp(shelter.live.updatedAt)
                          : t.warmstay.neverConfirmed}
                      </span>
                    </div>
                  </div>

                  {/* Separate Crowd-Verified Community Report (auto-expires in 3h) */}
                  {(() => {
                    const cr = latestReportByShelter.get(shelter.static.id);
                    if (!cr) return null;
                    return (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F5E5D0] bg-[#F5E5D0]/35 px-3 py-2 text-[11px] text-[#183451]">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Users className="h-3 w-3 text-[#416F9D]" />
                          Community report (unverified): {reportStatusLabel[cr.status]}
                          {cr.estimatedBeds !== null ? ` (~${cr.estimatedBeds} beds)` : ''}
                        </span>
                        <span className="font-mono text-[#34495E]">{formatExpiry(cr.expiresAt)}</span>
                      </div>
                    );
                  })()}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE3EA] pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReserveError('');
                        setReserveSuccess(null);
                        setActiveShelter(shelter);
                      }}
                      className="winter-cta cursor-pointer rounded-lg px-4 py-2 text-xs font-medium"
                    >
                      {shelter.static.supportsReservations && !shelter.live.isTemporarilyClosed
                        ? t.warmstay.reserveBtn
                        : t.warmstay.viewDetails}
                    </button>
                    {shelter.static.supportsReservations && (
                      <span className="text-[11px] font-medium text-[#416F9D]">
                        Online booking open
                      </span>
                    )}
                  </div>

                  {shelter.static.latitude !== null && shelter.static.longitude !== null && (
                    <a
                      href={`https://www.openstreetmap.org/directions?to=${shelter.static.latitude}%2C${shelter.static.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#416F9D] hover:text-[#183451]"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      <span>{t.warmstay.directions}</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail Slide-Over / Modal */}
      {activeShelter && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#183451]/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DCE3EA] bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#416F9D]">
                  {t.categories[activeShelter.static.category]} · {activeShelter.static.demographic}
                </p>
                <h2 className="font-display mt-1 text-3xl font-semibold text-[#183451]">
                  {activeShelter.static.name}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isSpeechSupported() && (
                  <button
                    type="button"
                    onClick={() => {
                      if (speaking) {
                        stopSpeech();
                        setSpeaking(false);
                        return;
                      }
                      const availability =
                        activeShelter.live.availableBeds !== null
                          ? `${activeShelter.live.availableBeds} reported beds available`
                          : t.confidence[activeShelter.live.confidence];
                      const script = `${activeShelter.static.name}. ${t.categories[activeShelter.static.category]}. Address: ${activeShelter.static.address}, ${activeShelter.static.city}, ${activeShelter.static.state}. Opening hours: ${activeShelter.static.openingHours}. ${activeShelter.static.helpline ? `Helpline: ${activeShelter.static.helpline}.` : ''} Status: ${availability}.`;
                      setSpeaking(true);
                      speakText(script, lang, () => setSpeaking(false));
                    }}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#A9CBE8] bg-[#DCEEFF]/60 px-3 text-xs font-medium text-[#183451] hover:bg-[#DCEEFF]"
                  >
                    {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    <span>{speaking ? 'Stop' : 'Listen'}</span>
                  </button>
                )}
                <button
                  type="button"
                  aria-label={t.warmstay.close}
                  onClick={() => {
                    stopSpeech();
                    setSpeaking(false);
                    setActiveShelter(null);
                  }}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#DCE3EA] text-[#183451] hover:bg-[#DCEEFF]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Type A Box */}
            <div className="mt-6 rounded-xl border border-[#DCE3EA] bg-[#F7FAFD] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#183451]">
                <ShieldCheck className="h-4 w-4 text-[#416F9D]" />
                <span>
                  {t.warmstay.typeALabel} — {t.status[activeShelter.static.verificationStatus]}
                </span>
              </div>
              <dl className="mt-3 space-y-2 text-sm text-[#34495E]">
                <div>
                  <dt className="text-xs text-[#416F9D]">Address</dt>
                  <dd>{activeShelter.static.address}, {activeShelter.static.city}, {activeShelter.static.state} {activeShelter.static.postalCode || ''}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#416F9D]">Operating body</dt>
                  <dd>{activeShelter.static.organisationName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#416F9D]">Opening hours</dt>
                  <dd>{activeShelter.static.openingHours}</dd>
                </div>
                {activeShelter.static.helpline && (() => {
                  const dial = extractDialablePhone(activeShelter.static.helpline);
                  return (
                    <div className="flex flex-wrap items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-[#416F9D]" />
                      <dd>{activeShelter.static.helpline}</dd>
                      {dial && (
                        <a
                          href={`tel:${dial}`}
                          className="rounded-md bg-[#DCEEFF] px-2.5 py-0.5 text-xs font-medium text-[#183451] hover:bg-[#A9CBE8]"
                        >
                          Tap to call
                        </a>
                      )}
                    </div>
                  );
                })()}
                <div>
                  <dt className="text-xs text-[#416F9D]">Published facilities</dt>
                  <dd>{activeShelter.static.facilities.join(' · ')}</dd>
                </div>
                {activeShelter.static.publishedCapacityNote && (
                  <div>
                    <dt className="text-xs text-[#416F9D]">Published note</dt>
                    <dd>{activeShelter.static.publishedCapacityNote}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-[#416F9D]">{t.warmstay.sourceLabel}</dt>
                  <dd>
                    <a
                      href={activeShelter.static.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#416F9D] hover:text-[#183451]"
                    >
                      <span>{activeShelter.static.sourceName}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </dd>
                </div>
              </dl>
            </div>

            {/* Type B Box */}
            <div className="mt-4 rounded-xl border border-[#A9CBE8] bg-[#DCEEFF]/45 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#183451]">
                <Clock3 className="h-4 w-4 text-[#416F9D]" />
                <span>
                  {t.warmstay.typeBLabel} — {t.confidence[activeShelter.live.confidence]}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#416F9D]">Available beds</p>
                  <p className="font-mono text-lg font-medium tabular-nums text-[#183451]">
                    {activeShelter.live.availableBeds !== null
                      ? `${activeShelter.live.availableBeds}${
                          activeShelter.live.totalOperationalCapacity !== null
                            ? ` / ${activeShelter.live.totalOperationalCapacity}`
                            : ''
                        }`
                      : 'Unknown'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#416F9D]">{t.warmstay.lastUpdated}</p>
                  <p className="font-mono text-sm tabular-nums text-[#183451]">
                    {activeShelter.live.updatedAt
                      ? formatTimestamp(activeShelter.live.updatedAt)
                      : t.warmstay.neverConfirmed}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-xs text-[#34495E]">
                Source: {activeShelter.live.updatedByOrg}
                {activeShelter.live.statusNote ? ` · ${activeShelter.live.statusNote}` : ''}
              </p>
            </div>

            {/* Crowd-Verified Community Reports (Strictly separate from Host-Verified Type B; 3h expiry) */}
            <div className="mt-4 rounded-xl border border-[#F5E5D0] bg-[#F5E5D0]/28 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#183451]">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#416F9D]" />
                  <span>Community Report · Unverified (Auto-expires in 3h)</span>
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#34495E]">
                Just visited this shelter? Share what you saw to help others tonight. Community notes
                never replace official host-verified records above.
              </p>

              {activeShelterReports.length > 0 && (
                <ul className="mt-3 space-y-2 border-b border-[#DCE3EA] pb-3 text-xs">
                  {activeShelterReports.slice(0, 3).map((cr) => (
                    <li key={cr.id} className="rounded-lg bg-white/85 px-3 py-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[#183451]">
                          {reportStatusLabel[cr.status]}
                          {cr.estimatedBeds !== null ? ` (~${cr.estimatedBeds} beds)` : ''}
                        </span>
                        <span className="font-mono text-[11px] text-[#416F9D]">
                          {formatExpiry(cr.expiresAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#34495E]">
                        By {cr.reporterName} · {formatTimestamp(cr.createdAt)}
                        {cr.note ? ` — “${cr.note}”` : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleSubmitCommunityReport} className="mt-3 space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  {(['beds_available', 'full', 'closed'] as CommunityReportStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setReportStatus(st)}
                      className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        reportStatus === st
                          ? 'border-[#183451] bg-[#183451] text-white'
                          : 'border-[#DCE3EA] bg-white text-[#183451] hover:bg-[#DCEEFF]'
                      }`}
                    >
                      {reportStatusLabel[st]}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {reportStatus === 'beds_available' && (
                    <input
                      type="number"
                      min={1}
                      max={500}
                      placeholder="Approx beds (opt.)"
                      value={reportBeds}
                      onChange={(e) => setReportBeds(e.target.value)}
                      className="h-9 rounded-lg border border-[#DCE3EA] bg-white px-2.5 text-xs"
                    />
                  )}
                  <input
                    type="text"
                    placeholder="Your name (optional)"
                    value={reportName}
                    onChange={(e) => setReportName(e.target.value)}
                    className="h-9 rounded-lg border border-[#DCE3EA] bg-white px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Short note (e.g. gate open)"
                    value={reportNote}
                    onChange={(e) => setReportNote(e.target.value)}
                    className="h-9 rounded-lg border border-[#DCE3EA] bg-white px-2.5 text-xs"
                  />
                </div>
                {reportErr && <p className="text-xs text-[#183451]">{reportErr}</p>}
                {reportMsg && <p className="text-xs font-medium text-[#416F9D]">{reportMsg}</p>}
                <button
                  type="submit"
                  disabled={reportBusy}
                  className="cursor-pointer rounded-lg border border-[#416F9D] bg-white px-3.5 py-1.5 text-xs font-medium text-[#183451] hover:bg-[#DCEEFF] disabled:opacity-60"
                >
                  {reportBusy ? 'Posting…' : 'Post 3h community report'}
                </button>
              </form>
            </div>

            {/* Reservation Flow */}
            <div className="mt-6 border-t border-[#DCE3EA] pt-5">
              {activeShelter.static.supportsReservations && !activeShelter.live.isTemporarilyClosed ? (
                reserveSuccess ? (
                  <div className="rounded-xl border border-[#A9CBE8] bg-[#F7FAFD] p-5 text-center">
                    <p className="text-sm font-semibold text-[#183451]">
                      Stay Request Submitted
                    </p>
                    <p className="mt-1 font-mono text-lg tabular-nums text-[#416F9D]">
                      {reserveSuccess.code}
                    </p>
                    {reserveSuccess.qrDataUrl && (
                      <img
                        src={reserveSuccess.qrDataUrl}
                        alt="Reservation confirmation QR code"
                        className="mx-auto mt-3 h-40 w-40 rounded-lg border border-[#DCE3EA] bg-white p-1"
                      />
                    )}
                    <p className="mt-2 text-xs text-[#34495E]">
                      Show this confirmation code upon check-in. Track updates in your dashboard.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleReserve} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold text-[#183451]">
                        {t.warmstay.reserveBtn}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setGuestName('Demo Test Visitor');
                          setGuestPhone('9000000000');
                          setGuests(1);
                          setCheckInDate(new Date().toISOString().slice(0, 10));
                          setReserveError('');
                        }}
                        className="cursor-pointer rounded-lg border border-[#A9CBE8] bg-[#DCEEFF]/60 px-3 py-1 text-xs font-medium text-[#183451] hover:bg-[#DCEEFF]"
                      >
                        Fill demo details
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        required
                        type="text"
                        placeholder="Full name"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        className="h-10 rounded-lg border border-[#DCE3EA] px-3 text-sm"
                      />
                      <input
                        required
                        type="tel"
                        placeholder="Contact phone"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        className="h-10 rounded-lg border border-[#DCE3EA] px-3 text-sm"
                      />
                      <input
                        required
                        type="date"
                        value={checkInDate}
                        onChange={(e) => setCheckInDate(e.target.value)}
                        className="h-10 rounded-lg border border-[#DCE3EA] px-3 text-sm"
                      />
                      <input
                        required
                        type="number"
                        min={1}
                        max={6}
                        value={guests}
                        onChange={(e) => setGuests(Number(e.target.value))}
                        className="h-10 rounded-lg border border-[#DCE3EA] px-3 text-sm"
                      />
                    </div>
                    {reserveError && (
                      <p className="text-xs text-[#183451]">{reserveError}</p>
                    )}
                    <button
                      type="submit"
                      disabled={reserveBusy}
                      className="winter-cta cursor-pointer rounded-lg px-5 py-2.5 text-sm font-medium disabled:opacity-60"
                    >
                      {reserveBusy ? 'Submitting…' : t.warmstay.reserveBtn}
                    </button>
                  </form>
                )
              ) : (
                <p className="text-xs leading-relaxed text-[#34495E]">
                  {activeShelter.live.isTemporarilyClosed
                    ? 'This location is temporarily unavailable.'
                    : t.warmstay.reservationUnsupported}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
