import { useMemo, useState } from 'react';
import { ExternalLink, Package, Search, X } from 'lucide-react';
import { apiRequest, formatTimestamp } from '../lib/api.ts';
import type { EssentialItemRecord, EssentialItemType, OrganisationRecord } from '../types.ts';
import type { Translations } from '../i18n/translations.ts';

interface WarmKitPageProps {
  t: Translations;
  essentials: EssentialItemRecord[];
  organisations: OrganisationRecord[];
}

export function WarmKitPage({ t, essentials, organisations }: WarmKitPageProps) {
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedState, setSelectedState] = useState<string>('');
  const [query, setQuery] = useState('');
  const [activeItem, setActiveItem] = useState<EssentialItemRecord | null>(null);

  // Request modal form
  const [requesterName, setRequesterName] = useState('');
  const [phone, setPhone] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizePreference, setSizePreference] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const states = useMemo(
    () => Array.from(new Set(essentials.map((e) => e.state))).sort(),
    [essentials]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return essentials.filter((item) => {
      if (selectedType && item.itemType !== selectedType) return false;
      if (selectedState && item.state !== selectedState) return false;
      if (q) {
        const hay = `${item.itemName} ${item.organisationName} ${item.city} ${item.state} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [essentials, selectedType, selectedState, query]);

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    setBusy(true);
    setMsg(null);
    try {
      await apiRequest('/api/item-requests', {
        method: 'POST',
        body: JSON.stringify({
          itemId: activeItem.id,
          requesterName,
          phone,
          quantity,
          sizePreference,
          notes,
        }),
      });
      setMsg({
        type: 'ok',
        text: 'Request submitted. Track confirmation status in your dashboard or contact the organisation directly.',
      });
      setRequesterName('');
      setPhone('');
      setQuantity(1);
      setSizePreference('');
      setNotes('');
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to submit request.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl font-semibold text-[#183451] sm:text-5xl">
          {t.warmkit.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#34495E] sm:text-base">
          {t.warmkit.subtitle}
        </p>
      </div>

      {/* Filter Bar */}
      <div className="frost-panel mt-6 rounded-2xl p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <select
              aria-label="Filter by item type"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm text-[#183451]"
            >
              <option value="">{t.warmkit.allItems}</option>
              {(Object.keys(t.itemTypes) as EssentialItemType[]).map((type) => (
                <option key={type} value={type}>{t.itemTypes[type]}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-4">
            <select
              aria-label="Filter by state"
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm text-[#183451]"
            >
              <option value="">{t.hero.allStates}</option>
              {states.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
          <div className="relative sm:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#416F9D]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search blankets, jackets, organisation"
              className="h-10 w-full rounded-lg border border-[#DCE3EA] bg-white pl-9 pr-3 text-sm text-[#183451]"
            />
          </div>
        </div>
      </div>

      {/* Essentials Grid */}
      {filtered.length === 0 ? (
        <div className="frost-card mt-8 rounded-2xl p-10 text-center text-sm text-[#34495E]">
          {t.warmkit.emptyState}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="frost-card flex flex-col justify-between rounded-2xl p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#416F9D]">
                  <span className="font-medium">{t.itemTypes[item.itemType]}</span>
                  <span>
                    {item.distributionMode === 'borrow' ? t.warmkit.borrow : t.warmkit.donation}
                  </span>
                </div>

                <h2 className="font-display mt-2 text-2xl font-semibold text-[#183451]">
                  {item.itemName}
                </h2>
                <p className="mt-1 text-xs font-medium text-[#34495E]">
                  {item.organisationName} · {item.city}, {item.state}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#34495E]">
                  {item.description}
                </p>

                <div className="mt-4 rounded-xl border border-[#DCE3EA] bg-[#F7FAFD] p-3 text-xs text-[#34495E]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#183451]">
                      {item.availableQuantity !== null
                        ? `${t.warmkit.confirmedStock}: ${item.availableQuantity}`
                        : t.confidence[item.confidence]}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatTimestamp(item.lastUpdatedAt)}
                    </span>
                  </div>
                  <p className="mt-1">
                    {t.status[item.verificationStatus]} · Size: {item.size || 'Assorted'}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#DCE3EA] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMsg(null);
                    setActiveItem(item);
                  }}
                  className="winter-cta inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium"
                >
                  <Package className="h-3.5 w-3.5" />
                  <span>{t.warmkit.requestItem}</span>
                </button>
                {item.sourceUrl.startsWith('http') && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#416F9D] hover:text-[#183451]"
                  >
                    <span>Source</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Published NGO Directory */}
      <section className="mt-16 border-t border-[#DCE3EA] pt-12">
        <h2 className="font-display text-3xl font-semibold text-[#183451]">
          {t.warmkit.orgDirectoryTitle}
        </h2>
        <p className="mt-2 text-sm text-[#34495E]">
          {t.warmkit.orgDirectorySubtitle}
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {organisations.map((org) => (
            <div key={org.id} className="frost-card rounded-2xl p-6">
              <p className="text-xs text-[#416F9D]">
                {t.status[org.verificationStatus]} · {org.city}, {org.state}
              </p>
              <h3 className="font-display mt-1 text-2xl font-semibold text-[#183451]">
                {org.name}
              </h3>
              <p className="mt-2 text-xs text-[#34495E]">{org.address}</p>
              <p className="mt-2 text-sm leading-relaxed text-[#34495E]">
                {org.publishedWinterActivity}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EA] pt-3 text-xs text-[#34495E]">
                <span>{[org.phone, org.email].filter(Boolean).join(' · ')}</span>
                {org.sourceUrl.startsWith('http') && (
                  <a
                    href={org.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#416F9D] hover:text-[#183451]"
                  >
                    <span>Official source</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Request Item Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#183451]/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#DCE3EA] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#416F9D]">{activeItem.organisationName}</p>
                <h2 className="font-display text-2xl font-semibold text-[#183451]">
                  {activeItem.itemName}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setActiveItem(null)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#DCE3EA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeItem.isCampaignOnly && (
              <div className="mt-4 rounded-xl bg-[#F5E5D0]/55 px-4 py-3 text-xs text-[#183451]">
                {t.warmkit.campaignOnlyNote}
              </div>
            )}

            <p className="mt-3 text-xs text-[#34495E]">
              <strong>{t.warmkit.collectionPoint}:</strong> {activeItem.collectionLocation}
            </p>

            <form onSubmit={submitRequest} className="mt-5 space-y-3">
              <input
                required
                type="text"
                placeholder="Your full name"
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#DCE3EA] px-3 text-sm"
              />
              <input
                required
                type="tel"
                placeholder="Contact phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#DCE3EA] px-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="number"
                  min={1}
                  max={activeItem.availableQuantity ?? 10}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[#DCE3EA] px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Size (optional)"
                  value={sizePreference}
                  onChange={(e) => setSizePreference(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#DCE3EA] px-3 text-sm"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-[#DCE3EA] px-3 py-2 text-sm"
              />

              {msg && (
                <p
                  className={`rounded-lg px-3 py-2 text-xs ${
                    msg.type === 'ok'
                      ? 'bg-[#DCEEFF] text-[#183451]'
                      : 'bg-[#F5E5D0] text-[#183451]'
                  }`}
                >
                  {msg.text}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="winter-cta w-full cursor-pointer rounded-lg px-4 py-2.5 text-sm font-medium disabled:opacity-60"
              >
                {busy ? 'Submitting…' : t.warmkit.requestItem}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
