import { useState } from 'react';
import { CheckCircle2, MessageSquareText, ShieldAlert } from 'lucide-react';
import { apiRequest, formatTimestamp } from '../lib/api.ts';
import type { PilotFeedbackRecord } from '../types.ts';
import type { Translations } from '../i18n/translations.ts';

interface PartnerPageProps {
  t: Translations;
  pilotFeedback: PilotFeedbackRecord[];
}

export function PartnerPage({ t, pilotFeedback }: PartnerPageProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState('ngo');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [services, setServices] = useState('');
  const [publishedWinterActivity, setPublishedWinterActivity] = useState('');
  const [documentReference, setDocumentReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  // Honest field test / pilot feedback state (real testers only)
  const [fbName, setFbName] = useState('');
  const [fbRole, setFbRole] = useState<PilotFeedbackRecord['role']>('volunteer');
  const [fbCity, setFbCity] = useState('');
  const [fbHelpful, setFbHelpful] = useState(true);
  const [fbComment, setFbComment] = useState('');
  const [fbBusy, setFbBusy] = useState(false);
  const [fbErr, setFbErr] = useState('');
  const [fbOk, setFbOk] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSubmittedId(null);
    try {
      const res = await apiRequest<{ organisation: { id: string } }>(
        '/api/organisations/register',
        {
          method: 'POST',
          body: JSON.stringify({
            name,
            type,
            address,
            city,
            state,
            phone,
            email,
            website,
            services,
            publishedWinterActivity,
            documentReference,
          }),
        }
      );
      setSubmittedId(res.organisation.id);
      setName('');
      setAddress('');
      setCity('');
      setState('');
      setPhone('');
      setEmail('');
      setWebsite('');
      setServices('');
      setPublishedWinterActivity('');
      setDocumentReference('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setBusy(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFbBusy(true);
    setFbErr('');
    setFbOk('');
    try {
      await apiRequest('/api/pilot-feedback', {
        method: 'POST',
        body: JSON.stringify({
          name: fbName,
          role: fbRole,
          city: fbCity,
          helpful: fbHelpful,
          comment: fbComment,
        }),
      });
      setFbOk('Field test note saved — thank you for testing WarmStop.');
      setFbName('');
      setFbCity('');
      setFbComment('');
      setFbHelpful(true);
    } catch (err) {
      setFbErr(err instanceof Error ? err.message : 'Unable to save field test note.');
    } finally {
      setFbBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl font-semibold text-[#183451] sm:text-5xl">
          {t.partner.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#34495E] sm:text-base">
          {t.partner.subtitle}
        </p>
      </div>

      <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#DCE3EA] bg-white p-4 text-xs leading-relaxed text-[#34495E]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#416F9D]" />
        <span>
          Every submitted organisation starts in <strong>Pending verification</strong> status. Only
          after an administrator checks your registration reference and public source does WarmStop
          display a Verified label.
        </span>
      </div>

      {submittedId ? (
        <div className="frost-panel mt-8 rounded-2xl p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#416F9D]" />
          <h2 className="font-display mt-3 text-3xl font-semibold text-[#183451]">
            Application Received
          </h2>
          <p className="mt-2 text-sm text-[#34495E]">{t.partner.submittedMsg}</p>
          <p className="mt-3 font-mono text-xs text-[#416F9D]">Reference ID: {submittedId}</p>
          <button
            type="button"
            onClick={() => setSubmittedId(null)}
            className="winter-cta mt-6 cursor-pointer rounded-lg px-5 py-2.5 text-sm font-medium"
          >
            Submit another organisation
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="frost-panel mt-8 rounded-2xl p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#183451]">
                {t.partner.orgName} *
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#183451]">
                {t.partner.orgType} *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              >
                <option value="government_shelter_operator">Government shelter operator</option>
                <option value="ngo">Registered NGO / Trust</option>
                <option value="community_organisation">Community organisation</option>
                <option value="warming_space_host">Warming-space host</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#183451]">
                {t.partner.email} *
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#183451]">
                {t.partner.address} *
              </label>
              <input
                required
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#183451]">
                {t.partner.city} *
              </label>
              <input
                required
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#183451]">
                {t.partner.state} *
              </label>
              <input
                required
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#183451]">
                {t.partner.phone}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#183451]">
                {t.partner.website}
              </label>
              <input
                type="url"
                placeholder="https://"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#183451]">
                {t.partner.services}
              </label>
              <input
                type="text"
                placeholder="Overnight shelter, blankets, warm clothing"
                value={services}
                onChange={(e) => setServices(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#183451]">
                {t.partner.activity}
              </label>
              <textarea
                rows={3}
                value={publishedWinterActivity}
                onChange={(e) => setPublishedWinterActivity(e.target.value)}
                className="w-full rounded-lg border border-[#DCE3EA] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#183451]">
                Registration / verification document reference (optional)
              </label>
              <input
                type="text"
                placeholder="e.g., 80G / Society Registration / NITI Aayog Darpan ID"
                value={documentReference}
                onChange={(e) => setDocumentReference(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
              <p className="mt-1 text-xs text-[#34495E]">
                In production AWS deployment, uploaded certificates are stored privately in Amazon S3
                and never exposed publicly.
              </p>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-lg bg-[#F5E5D0] px-3 py-2 text-xs text-[#183451]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="winter-cta mt-6 cursor-pointer rounded-lg px-6 py-3 text-sm font-medium disabled:opacity-60"
          >
            {busy ? 'Submitting…' : t.partner.submitBtn}
          </button>
        </form>
      )}

      {/* Honest Field Test / Pilot Adoption Log (Zero fabricated testimonials) */}
      <section className="mt-14 border-t border-[#DCE3EA] pt-10">
        <div className="flex items-start gap-3">
          <MessageSquareText className="mt-1 h-5 w-5 shrink-0 text-[#416F9D]" />
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#183451]">
              Real-World Field Test Log
            </h2>
            <p className="mt-1 text-sm text-[#34495E]">
              Verified notes submitted directly by real citizens, night-outreach volunteers, shelter
              caretakers, or NGO staff who tested WarmStop. This log starts empty until real people
              record their test results.
            </p>
          </div>
        </div>

        <form onSubmit={handleFeedbackSubmit} className="frost-card mt-6 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Your name (optional)"
              value={fbName}
              onChange={(e) => setFbName(e.target.value)}
              className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
            />
            <select
              value={fbRole}
              onChange={(e) => setFbRole(e.target.value as PilotFeedbackRecord['role'])}
              className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
            >
              <option value="citizen">Citizen / Traveler</option>
              <option value="volunteer">Outreach Volunteer</option>
              <option value="caretaker">Shelter Caretaker</option>
              <option value="ngo">NGO / Coordinator</option>
            </select>
            <input
              required
              type="text"
              placeholder="City (e.g., Hyderabad) *"
              value={fbCity}
              onChange={(e) => setFbCity(e.target.value)}
              className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
            />
          </div>
          <textarea
            required
            rows={2}
            placeholder="What did you test (e.g., finding nearest shelter, voice read-aloud, calling helpline) and did it help? *"
            value={fbComment}
            onChange={(e) => setFbComment(e.target.value)}
            className="w-full rounded-lg border border-[#DCE3EA] bg-white px-3 py-2 text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[#183451]">
              <input
                type="checkbox"
                checked={fbHelpful}
                onChange={(e) => setFbHelpful(e.target.checked)}
              />
              WarmStop was helpful during this test
            </label>
            <button
              type="submit"
              disabled={fbBusy}
              className="winter-cta cursor-pointer rounded-lg px-5 py-2 text-xs font-medium disabled:opacity-60"
            >
              {fbBusy ? 'Saving…' : 'Log real field test'}
            </button>
          </div>
          {fbErr && <p className="text-xs text-[#183451]">{fbErr}</p>}
          {fbOk && <p className="text-xs font-medium text-[#416F9D]">{fbOk}</p>}
        </form>

        <div className="mt-6 space-y-3">
          {pilotFeedback.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#A9CBE8] bg-white/70 p-5 text-center text-xs text-[#34495E]">
              No field test entries recorded yet. Share WarmStop with a real volunteer, friend, or
              local shelter caretaker and log their feedback above before your pitch.
            </p>
          ) : (
            pilotFeedback.map((entry) => (
              <article key={entry.id} className="frost-card rounded-xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#183451]">
                    {entry.name} · {entry.role} · {entry.city}
                  </span>
                  <span className="font-mono text-[#416F9D]">
                    {entry.helpful ? 'Marked helpful' : 'Needs improvement'} · {formatTimestamp(entry.createdAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#34495E]">{entry.comment}</p>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
