import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  LogOut,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiRequest, formatTimestamp } from '../lib/api.ts';
import type {
  AuthUser,
  EssentialItemType,
  ShelterCategory,
  VerificationStatus,
  WarmStopSnapshot,
} from '../types.ts';
import type { Translations } from '../i18n/translations.ts';

interface DashboardPageProps {
  user: AuthUser;
  t: Translations;
  snapshot: WarmStopSnapshot;
  onSignOut: () => void;
}

type DashTab = 'overview' | 'live' | 'essentials' | 'requests' | 'admin_sources' | 'audit';

export function DashboardPage({ user, t, snapshot, onSignOut }: DashboardPageProps) {
  const isStaff = user.role === 'host' || user.role === 'admin';
  const isAdmin = user.role === 'admin';

  const [tab, setTab] = useState<DashTab>(isStaff ? 'live' : 'overview');
  const [notice, setNotice] = useState<string>('');
  const [err, setErr] = useState<string>('');

  // Live capacity editor state
  const [editShelterId, setEditShelterId] = useState('');
  const [editBeds, setEditBeds] = useState('');
  const [editCap, setEditCap] = useState('');
  const [editClosed, setEditClosed] = useState(false);
  const [editReserveEnabled, setEditReserveEnabled] = useState(false);
  const [editNote, setEditNote] = useState('');

  // SMS / WhatsApp Caretaker Check-In Simulator state (maps to Twilio / AWS SNS webhook)
  const [smsShelterId, setSmsShelterId] = useState('sh-demo-hyderabad-test');
  const [smsFrom, setSmsFrom] = useState('+91-90000-00000');
  const [smsMessage, setSmsMessage] = useState('BEDS 8');
  const [smsBusy, setSmsBusy] = useState(false);
  const [smsReply, setSmsReply] = useState('');
  const [smsError, setSmsError] = useState('');

  // New shelter state
  const [showNewShelter, setShowNewShelter] = useState(false);
  const [nsName, setNsName] = useState('');
  const [nsAddress, setNsAddress] = useState('');
  const [nsCity, setNsCity] = useState('');
  const [nsState, setNsState] = useState('');
  const [nsCategory, setNsCategory] = useState<ShelterCategory>('temporary_warming_space');
  const [nsReserve, setNsReserve] = useState(true);

  // New essential state
  const [newItemName, setNewItemName] = useState('');
  const [newItemType, setNewItemType] = useState<EssentialItemType>('blanket');
  const [newItemCity, setNewItemCity] = useState('Hyderabad');
  const [newItemState, setNewItemState] = useState('Telangana');
  const [newItemLocation, setNewItemLocation] = useState('');
  const [newItemQty, setNewItemQty] = useState('');
  const [newItemMode, setNewItemMode] = useState<'donation' | 'borrow'>('donation');

  // Inline inventory edits
  const [qtyEdits, setQtyEdits] = useState<Record<string, string>>({});

  // Admin JSON import
  const [impSource, setImpSource] = useState('');
  const [impUrl, setImpUrl] = useState('https://data.opencity.in/');
  const [impJson, setImpJson] = useState('');

  // QR modal state
  const [qrModal, setQrModal] = useState<{
    code: string;
    shelterName: string;
    guestName: string;
    guests: number;
    checkInDate: string;
    status: string;
    qrDataUrl: string;
  } | null>(null);

  const handleOpenQr = async (code: string) => {
    try {
      const res = await apiRequest<{
        reservation: {
          confirmationCode: string;
          shelterName: string;
          guestName: string;
          guests: number;
          checkInDate: string;
          status: string;
        };
        qrDataUrl: string;
      }>(`/api/reservations/${encodeURIComponent(code)}/qr`);
      setQrModal({
        code: res.reservation.confirmationCode,
        shelterName: res.reservation.shelterName,
        guestName: res.reservation.guestName,
        guests: res.reservation.guests,
        checkInDate: res.reservation.checkInDate,
        status: res.reservation.status,
        qrDataUrl: res.qrDataUrl,
      });
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to load QR code.');
    }
  };

  // Host QR Check-In Verifier state
  const [qrVerifyInput, setQrVerifyInput] = useState('');
  const [qrVerifyError, setQrVerifyError] = useState('');
  const [qrVerifyResult, setQrVerifyResult] = useState<{
    id: string;
    confirmationCode: string;
    shelterName: string;
    guestName: string;
    guests: number;
    checkInDate: string;
    status: string;
    qrDataUrl: string;
  } | null>(null);

  const handleVerifyCodeLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setQrVerifyError('');
    setQrVerifyResult(null);
    let candidate = qrVerifyInput.trim();
    if (!candidate) return;
    // Allow pasting raw JSON scanned from a QR code reader app
    if (candidate.startsWith('{')) {
      try {
        const parsed = JSON.parse(candidate) as { code?: string };
        if (parsed.code) candidate = parsed.code;
      } catch {
        setQrVerifyError('Invalid QR JSON payload. Paste the confirmation code like WS-DEMO01.');
        return;
      }
    }
    try {
      const res = await apiRequest<{
        reservation: {
          id: string;
          confirmationCode: string;
          shelterName: string;
          guestName: string;
          guests: number;
          checkInDate: string;
          status: string;
        };
        qrDataUrl: string;
      }>(`/api/reservations/${encodeURIComponent(candidate.toUpperCase())}/qr`);
      setQrVerifyResult({
        ...res.reservation,
        qrDataUrl: res.qrDataUrl,
      });
    } catch (e2) {
      setQrVerifyError(e2 instanceof Error ? e2.message : 'Reservation code not found.');
    }
  };

  const flash = (okText: string) => {
    setErr('');
    setNotice(okText);
  };

  const handleUpdateLive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editShelterId) return;
    try {
      await apiRequest(`/api/shelters/${editShelterId}/live`, {
        method: 'PATCH',
        body: JSON.stringify({
          availableBeds: editBeds === '' ? null : Number(editBeds),
          totalOperationalCapacity: editCap === '' ? null : Number(editCap),
          isTemporarilyClosed: editClosed,
          supportsReservations: editReserveEnabled,
          statusNote: editNote,
        }),
      });
      flash('Live status updated and broadcast in real time to all connected viewers.');
      setEditNote('');
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to update live status.');
    }
  };

  const handleSmsCheckIn = async (e: React.FormEvent, overrideMessage?: string) => {
    e.preventDefault();
    const msgToSend = (overrideMessage ?? smsMessage).trim();
    if (!smsShelterId || !msgToSend) return;
    setSmsBusy(true);
    setSmsError('');
    setSmsReply('');
    try {
      const res = await apiRequest<{ ok: boolean; reply: string }>('/api/webhooks/sms-checkin', {
        method: 'POST',
        body: JSON.stringify({
          shelterId: smsShelterId,
          from: smsFrom,
          message: msgToSend,
        }),
      });
      setSmsReply(res.reply);
      if (overrideMessage) setSmsMessage(overrideMessage);
      flash('SMS caretaker check-in processed and broadcast live.');
    } catch (e2) {
      setSmsError(e2 instanceof Error ? e2.message : 'SMS check-in failed.');
    } finally {
      setSmsBusy(false);
    }
  };

  const handleCreateShelter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/shelters', {
        method: 'POST',
        body: JSON.stringify({
          name: nsName,
          address: nsAddress,
          city: nsCity,
          state: nsState,
          category: nsCategory,
          supportsReservations: nsReserve,
        }),
      });
      flash(
        isAdmin
          ? 'New location published as Verified.'
          : 'New location submitted as Pending verification.'
      );
      setShowNewShelter(false);
      setNsName('');
      setNsAddress('');
      setNsCity('');
      setNsState('');
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to submit location.');
    }
  };

  const handleVerifyShelter = async (id: string, status: VerificationStatus) => {
    try {
      await apiRequest(`/api/shelters/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus: status }),
      });
      flash(`Updated shelter verification status to ${t.status[status]}.`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to update verification.');
    }
  };

  const handleVerifyOrg = async (id: string, status: VerificationStatus) => {
    try {
      await apiRequest(`/api/organisations/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus: status }),
      });
      flash(`Updated organisation status to ${t.status[status]}.`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to update organisation.');
    }
  };

  const handleAddEssential = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/essentials', {
        method: 'POST',
        body: JSON.stringify({
          itemName: newItemName,
          itemType: newItemType,
          city: newItemCity,
          state: newItemState,
          collectionLocation: newItemLocation,
          availableQuantity: newItemQty === '' ? null : Number(newItemQty),
          distributionMode: newItemMode,
        }),
      });
      flash('WarmKit inventory listing published.');
      setNewItemName('');
      setNewItemLocation('');
      setNewItemQty('');
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to add essential.');
    }
  };

  const handleUpdateQty = async (id: string) => {
    const raw = qtyEdits[id];
    try {
      await apiRequest(`/api/essentials/${id}/inventory`, {
        method: 'PATCH',
        body: JSON.stringify({
          availableQuantity: raw === '' || raw === undefined ? null : Number(raw),
        }),
      });
      flash('Live inventory count updated.');
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to update inventory.');
    }
  };

  const handleReservationStatus = async (id: string, status: string) => {
    try {
      await apiRequest(`/api/reservations/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      flash(`Reservation moved to ${status}.`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to update reservation.');
    }
  };

  const handleItemReqStatus = async (id: string, status: string) => {
    try {
      await apiRequest(`/api/item-requests/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      flash(`Item request moved to ${status}.`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to update item request.');
    }
  };

  const handleFreshnessScan = async () => {
    try {
      const res = await apiRequest<{ flagged: number }>('/api/admin/freshness-scan', {
        method: 'POST',
      });
      flash(`Freshness scan complete. Flagged ${res.flagged} stale record(s).`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Freshness scan failed.');
    }
  };

  const handleImportDataset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsed = JSON.parse(impJson);
      const res = await apiRequest<{ imported: number; skippedDuplicates: number }>(
        '/api/admin/import-source',
        {
          method: 'POST',
          body: JSON.stringify({
            sourceName: impSource,
            sourceUrl: impUrl,
            records: Array.isArray(parsed) ? parsed : [parsed],
          }),
        }
      );
      flash(
        `Imported ${res.imported} record(s) (skipped ${res.skippedDuplicates} duplicates).`
      );
      setImpSource('');
      setImpJson('');
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Invalid JSON payload or import failed.');
    }
  };

  const verifiedShelters = snapshot.shelters.filter(
    (s) => s.static.verificationStatus === 'verified'
  ).length;
  const pendingOrgs = snapshot.organisations.filter(
    (o) => o.verificationStatus === 'pending_verification'
  ).length;
  const liveUpdatedShelters = snapshot.shelters.filter((s) => s.live.updatedAt !== null).length;

  const tabs: Array<{ id: DashTab; label: string; visible: boolean }> = [
    { id: 'overview', label: 'Overview', visible: true },
    { id: 'live', label: 'Shelters & Live Status', visible: isStaff },
    { id: 'essentials', label: 'WarmKit Inventory', visible: isStaff },
    { id: 'requests', label: 'Reservations & Requests', visible: true },
    { id: 'admin_sources', label: 'Verification & Sources', visible: isAdmin },
    { id: 'audit', label: 'Audit Trail', visible: isAdmin },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#416F9D]">
            {user.role === 'admin'
              ? 'Administrator Dashboard'
              : user.role === 'host'
                ? 'Organisation Operator Dashboard'
                : 'Community Member Dashboard'}
          </p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#183451]">
            {user.name}
          </h1>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DCE3EA] bg-white px-4 py-2 text-xs font-medium text-[#183451] hover:bg-[#DCEEFF]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>

      {/* Real Platform Metrics (No fabricated impact stats!) */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="frost-card rounded-2xl p-5">
          <p className="text-xs text-[#416F9D]">Published Shelters</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#183451]">
            {snapshot.shelters.length}
          </p>
        </div>
        <div className="frost-card rounded-2xl p-5">
          <p className="text-xs text-[#416F9D]">Admin-Verified Shelters</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#183451]">
            {verifiedShelters}
          </p>
        </div>
        <div className="frost-card rounded-2xl p-5">
          <p className="text-xs text-[#416F9D]">Live Status Reported</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#183451]">
            {liveUpdatedShelters}
          </p>
        </div>
        <div className="frost-card rounded-2xl p-5">
          <p className="text-xs text-[#416F9D]">Pending Org Reviews</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#183451]">
            {pendingOrgs}
          </p>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="mt-8 flex flex-wrap gap-1 rounded-xl bg-[#DCEEFF]/65 p-1">
        {tabs
          .filter((tb) => tb.visible)
          .map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id)}
              className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                tab === tb.id
                  ? 'bg-white text-[#183451] shadow-sm'
                  : 'text-[#34495E] hover:text-[#183451]'
              }`}
            >
              {tb.label}
            </button>
          ))}
      </div>

      {(notice || err) && (
        <div
          className={`mt-4 rounded-xl px-4 py-3 text-xs ${
            err ? 'bg-[#F5E5D0] text-[#183451]' : 'bg-[#DCEEFF] text-[#183451]'
          }`}
        >
          {err || notice}
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="frost-card rounded-2xl p-6">
            <h2 className="font-display text-2xl font-semibold text-[#183451]">
              Your Activity Snapshot
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#34495E]">
              WarmStop syncs in real time using live server events. All counts reflect records
              actually stored in the database.
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between border-b border-[#DCE3EA] pb-2">
                <dt className="text-[#34495E]">Stay reservations recorded</dt>
                <dd className="font-mono tabular-nums text-[#183451]">
                  {snapshot.reservations.length}
                </dd>
              </div>
              <div className="flex justify-between border-b border-[#DCE3EA] pb-2">
                <dt className="text-[#34495E]">WarmKit item requests</dt>
                <dd className="font-mono tabular-nums text-[#183451]">
                  {snapshot.itemRequests.length}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#34495E]">Registered organisations</dt>
                <dd className="font-mono tabular-nums text-[#183451]">
                  {snapshot.organisations.length}
                </dd>
              </div>
            </dl>
          </div>

          <div className="frost-card rounded-2xl p-6">
            <h2 className="font-display text-2xl font-semibold text-[#183451]">
              Data Integrity Rules
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#34495E]">
              <li>Type A (Source-listed / Verified) fields are never overwritten by live updates.</li>
              <li>Unconfirmed shelters always display &ldquo;Availability unknown&rdquo;.</li>
              <li>Historical NGO campaigns are never displayed as live stock.</li>
              <li>Every status change writes an immutable audit log entry.</li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB: SHELTERS & LIVE STATUS (HOST + ADMIN) */}
      {tab === 'live' && isStaff && (
        <div className="mt-6 space-y-6">
          <div className="frost-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#183451]">
                  Update Live Availability (Type B)
                </h2>
                <p className="text-xs text-[#34495E]">
                  Changes broadcast immediately to WarmStay maps and cards without touching Type A
                  source records.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewShelter((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#A9CBE8] bg-white px-3.5 py-2 text-xs font-medium text-[#183451] hover:bg-[#DCEEFF]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add new location</span>
              </button>
            </div>

            <form onSubmit={handleUpdateLive} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-6">
              <div className="sm:col-span-3">
                <select
                  required
                  value={editShelterId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setEditShelterId(id);
                    const s = snapshot.shelters.find((x) => x.static.id === id);
                    if (s) {
                      setEditBeds(s.live.availableBeds === null ? '' : String(s.live.availableBeds));
                      setEditCap(
                        s.live.totalOperationalCapacity === null
                          ? ''
                          : String(s.live.totalOperationalCapacity)
                      );
                      setEditClosed(s.live.isTemporarilyClosed);
                      setEditReserveEnabled(s.static.supportsReservations);
                    }
                  }}
                  className="h-10 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
                >
                  <option value="">Select shelter / warming space</option>
                  {snapshot.shelters.map((s) => (
                    <option key={s.static.id} value={s.static.id}>
                      {s.static.city} — {s.static.name}
                    </option>
                  ))}
                </select>
              </div>

              <input
                type="number"
                min={0}
                placeholder="Available beds"
                value={editBeds}
                onChange={(e) => setEditBeds(e.target.value)}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
              <input
                type="number"
                min={0}
                placeholder="Total capacity"
                value={editCap}
                onChange={(e) => setEditCap(e.target.value)}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
              <button
                type="submit"
                className="winter-cta h-10 cursor-pointer rounded-lg px-4 text-sm font-medium"
              >
                Publish live
              </button>

              <input
                type="text"
                placeholder="Optional operational note (e.g. evening intake open 7 PM)"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm sm:col-span-4"
              />
              <label className="flex items-center gap-2 text-xs text-[#34495E]">
                <input
                  type="checkbox"
                  checked={editReserveEnabled}
                  onChange={(e) => setEditReserveEnabled(e.target.checked)}
                />
                Allow online booking
              </label>
              <label className="flex items-center gap-2 text-xs text-[#34495E]">
                <input
                  type="checkbox"
                  checked={editClosed}
                  onChange={(e) => setEditClosed(e.target.checked)}
                />
                Temporarily closed
              </label>
            </form>

            {/* SMS / WhatsApp Caretaker Check-In (AWS SNS / Twilio Webhook) */}
            <div className="mt-6 border-t border-[#DCE3EA] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#183451]">
                    SMS / WhatsApp Check-In Webhook
                  </h3>
                  <p className="text-xs text-[#34495E]">
                    Caretakers without a dashboard simply text <code className="font-mono text-[#183451]">BEDS 8</code>,{' '}
                    <code className="font-mono text-[#183451]">FULL</code>, <code className="font-mono text-[#183451]">CLOSED</code>, or{' '}
                    <code className="font-mono text-[#183451]">OPEN</code> to <code className="font-mono">POST /api/webhooks/sms-checkin</code> (mirrored in <code className="font-mono">aws/lambda_handler.py</code>).
                  </p>
                </div>
              </div>
              <form onSubmit={handleSmsCheckIn} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                <select
                  value={smsShelterId}
                  onChange={(e) => setSmsShelterId(e.target.value)}
                  className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-xs sm:col-span-5"
                >
                  {snapshot.shelters.map((s) => (
                    <option key={s.static.id} value={s.static.id}>
                      {s.static.city} — {s.static.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={smsFrom}
                  onChange={(e) => setSmsFrom(e.target.value)}
                  placeholder="Caretaker phone"
                  className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-xs sm:col-span-3"
                />
                <input
                  type="text"
                  value={smsMessage}
                  onChange={(e) => setSmsMessage(e.target.value)}
                  placeholder="e.g. BEDS 8"
                  className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 font-mono text-xs sm:col-span-2"
                />
                <button
                  type="submit"
                  disabled={smsBusy}
                  className="winter-cta h-10 cursor-pointer rounded-lg px-3 text-xs font-medium disabled:opacity-60 sm:col-span-2"
                >
                  {smsBusy ? 'Sending…' : 'Simulate SMS'}
                </button>
              </form>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="text-[#416F9D]">Quick commands:</span>
                {['BEDS 12', 'BEDS 4', 'FULL', 'CLOSED', 'OPEN'].map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={(e) => handleSmsCheckIn(e, cmd)}
                    className="cursor-pointer rounded-md border border-[#DCE3EA] bg-white px-2.5 py-1 font-mono text-[#183451] hover:bg-[#DCEEFF]"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
              {smsError && <p className="mt-2 text-xs text-[#183451]">{smsError}</p>}
              {smsReply && (
                <p className="mt-2 rounded-lg border border-[#A9CBE8] bg-[#DCEEFF]/55 px-3 py-2 text-xs text-[#183451]">
                  Reply sent: {smsReply}
                </p>
              )}
            </div>

            {showNewShelter && (
              <form
                onSubmit={handleCreateShelter}
                className="mt-6 grid grid-cols-1 gap-3 border-t border-[#DCE3EA] pt-5 sm:grid-cols-2"
              >
                <input
                  required
                  type="text"
                  placeholder="Location name"
                  value={nsName}
                  onChange={(e) => setNsName(e.target.value)}
                  className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
                />
                <select
                  value={nsCategory}
                  onChange={(e) => setNsCategory(e.target.value as ShelterCategory)}
                  className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
                >
                  {(Object.keys(t.categories) as ShelterCategory[]).map((cat) => (
                    <option key={cat} value={cat}>{t.categories[cat]}</option>
                  ))}
                </select>
                <input
                  required
                  type="text"
                  placeholder="Street address"
                  value={nsAddress}
                  onChange={(e) => setNsAddress(e.target.value)}
                  className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm sm:col-span-2"
                />
                <input
                  required
                  type="text"
                  placeholder="City"
                  value={nsCity}
                  onChange={(e) => setNsCity(e.target.value)}
                  className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
                />
                <input
                  required
                  type="text"
                  placeholder="State"
                  value={nsState}
                  onChange={(e) => setNsState(e.target.value)}
                  className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
                />
                <label className="flex items-center gap-2 text-xs text-[#34495E]">
                  <input
                    type="checkbox"
                    checked={nsReserve}
                    onChange={(e) => setNsReserve(e.target.checked)}
                  />
                  Supports online stay requests
                </label>
                <button
                  type="submit"
                  className="winter-cta h-10 cursor-pointer rounded-lg px-4 text-sm font-medium"
                >
                  Save location
                </button>
              </form>
            )}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#DCE3EA] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#DCE3EA] bg-[#F7FAFD] text-[#183451]">
                <tr>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">City / State</th>
                  <th className="px-4 py-3 font-medium">Type A Status</th>
                  <th className="px-4 py-3 font-medium">Live Beds</th>
                  <th className="px-4 py-3 font-medium">Last Updated</th>
                  {isAdmin && <th className="px-4 py-3 font-medium">Verify</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {snapshot.shelters.map((s) => (
                  <tr key={s.static.id}>
                    <td className="px-4 py-3 font-medium text-[#183451]">{s.static.name}</td>
                    <td className="px-4 py-3 text-[#34495E]">
                      {s.static.city}, {s.static.state}
                    </td>
                    <td className="px-4 py-3 text-[#416F9D]">
                      {t.status[s.static.verificationStatus]}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#183451]">
                      {s.live.availableBeds !== null ? s.live.availableBeds : 'Unknown'}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#34495E]">
                      {s.live.updatedAt ? formatTimestamp(s.live.updatedAt) : '—'}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleVerifyShelter(s.static.id, 'verified')}
                            className="cursor-pointer font-medium text-[#416F9D] hover:text-[#183451]"
                          >
                            Verify
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleVerifyShelter(s.static.id, 'needs_reverification')
                            }
                            className="cursor-pointer text-[#34495E] hover:text-[#183451]"
                          >
                            Flag
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: WARMKIT INVENTORY */}
      {tab === 'essentials' && isStaff && (
        <div className="mt-6 space-y-6">
          <form onSubmit={handleAddEssential} className="frost-panel rounded-2xl p-6">
            <h2 className="font-display text-2xl font-semibold text-[#183451]">
              Add Confirmed Winter Essential Listing
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                required
                type="text"
                placeholder="Item name (e.g. Heavy wool blankets)"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
              <select
                value={newItemType}
                onChange={(e) => setNewItemType(e.target.value as EssentialItemType)}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              >
                {(Object.keys(t.itemTypes) as EssentialItemType[]).map((it) => (
                  <option key={it} value={it}>{t.itemTypes[it]}</option>
                ))}
              </select>
              <select
                value={newItemMode}
                onChange={(e) => setNewItemMode(e.target.value as 'donation' | 'borrow')}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              >
                <option value="donation">Donation (free)</option>
                <option value="borrow">Borrow</option>
              </select>
              <input
                required
                type="text"
                placeholder="Collection location"
                value={newItemLocation}
                onChange={(e) => setNewItemLocation(e.target.value)}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm sm:col-span-2"
              />
              <input
                type="number"
                min={0}
                placeholder="Confirmed qty (blank = unknown)"
                value={newItemQty}
                onChange={(e) => setNewItemQty(e.target.value)}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
              <input
                required
                type="text"
                placeholder="City"
                value={newItemCity}
                onChange={(e) => setNewItemCity(e.target.value)}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
              <input
                required
                type="text"
                placeholder="State"
                value={newItemState}
                onChange={(e) => setNewItemState(e.target.value)}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
              <button
                type="submit"
                className="winter-cta h-10 cursor-pointer rounded-lg px-4 text-sm font-medium"
              >
                Publish item
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#DCE3EA] rounded-2xl border border-[#DCE3EA] bg-white">
            {snapshot.essentials.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-xs"
              >
                <div>
                  <p className="font-medium text-[#183451]">{item.itemName}</p>
                  <p className="text-[#34495E]">
                    {item.organisationName} · {item.city} · Updated{' '}
                    {formatTimestamp(item.lastUpdatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    placeholder={
                      item.availableQuantity !== null ? String(item.availableQuantity) : 'Qty'
                    }
                    value={qtyEdits[item.id] ?? ''}
                    onChange={(e) =>
                      setQtyEdits((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    className="h-9 w-24 rounded-lg border border-[#DCE3EA] px-2 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateQty(item.id)}
                    className="winter-cta h-9 cursor-pointer rounded-lg px-3 text-xs font-medium"
                  >
                    Save qty
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: RESERVATIONS & REQUESTS */}
      {tab === 'requests' && (
        <div className="mt-6 space-y-6">
          {isStaff && (
            <section className="frost-panel rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#183451]">
                    Host QR Check-In Verifier
                  </h2>
                  <p className="text-xs text-[#34495E]">
                    Enter a guest&apos;s confirmation code (e.g. WS-DEMO01) or paste scanned QR text
                    to verify and check them in.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setQrVerifyInput('WS-DEMO01')}
                  className="cursor-pointer rounded-lg border border-[#A9CBE8] bg-white px-3 py-1.5 text-xs font-medium text-[#183451] hover:bg-[#DCEEFF]"
                >
                  Use WS-DEMO01
                </button>
              </div>
              <form
                onSubmit={handleVerifyCodeLookup}
                className="mt-4 flex flex-col gap-3 sm:flex-row"
              >
                <input
                  required
                  type="text"
                  value={qrVerifyInput}
                  onChange={(e) => setQrVerifyInput(e.target.value)}
                  placeholder="Enter confirmation code (WS-DEMO01) or scanned QR JSON"
                  className="h-10 flex-1 rounded-lg border border-[#DCE3EA] bg-white px-3 font-mono text-xs text-[#183451]"
                />
                <button
                  type="submit"
                  className="winter-cta h-10 cursor-pointer rounded-lg px-5 text-xs font-medium whitespace-nowrap"
                >
                  Verify QR / Code
                </button>
              </form>

              {qrVerifyError && (
                <p className="mt-3 rounded-lg bg-[#F5E5D0] px-3 py-2 text-xs text-[#183451]">
                  {qrVerifyError}
                </p>
              )}

              {qrVerifyResult && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#A9CBE8] bg-white p-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={qrVerifyResult.qrDataUrl}
                      alt={`QR for ${qrVerifyResult.confirmationCode}`}
                      className="h-20 w-20 rounded-lg border border-[#DCE3EA] bg-white p-1"
                    />
                    <div className="text-xs">
                      <p className="font-mono text-sm font-semibold text-[#183451]">
                        {qrVerifyResult.confirmationCode}
                      </p>
                      <p className="mt-0.5 font-medium text-[#183451]">
                        {qrVerifyResult.guestName} · {qrVerifyResult.guests} guest(s)
                      </p>
                      <p className="text-[#34495E]">
                        {qrVerifyResult.shelterName} · {qrVerifyResult.checkInDate}
                      </p>
                      <p className="mt-0.5 font-medium text-[#416F9D]">
                        Status: {qrVerifyResult.status.replace('_', ' ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await handleReservationStatus(qrVerifyResult.id, 'checked_in');
                        setQrVerifyResult((prev) =>
                          prev ? { ...prev, status: 'checked_in' } : null
                        );
                      }}
                      className="winter-cta cursor-pointer rounded-lg px-4 py-2 text-xs font-medium"
                    >
                      Confirm Check-In
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await handleReservationStatus(qrVerifyResult.id, 'checked_out');
                        setQrVerifyResult((prev) =>
                          prev ? { ...prev, status: 'checked_out' } : null
                        );
                      }}
                      className="cursor-pointer rounded-lg border border-[#DCE3EA] bg-[#F7FAFD] px-4 py-2 text-xs font-medium text-[#183451] hover:bg-[#DCEEFF]"
                    >
                      Check Out
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-[#DCE3EA] bg-white p-6">
              <h2 className="font-display text-2xl font-semibold text-[#183451]">
                Stay Reservations
              </h2>
            {snapshot.reservations.length === 0 ? (
              <p className="mt-3 text-xs text-[#34495E]">No stay reservations submitted yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-[#DCE3EA]">
                {snapshot.reservations.map((r) => (
                  <div key={r.id} className="py-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#183451]">
                        {r.confirmationCode}
                      </span>
                      <span className="text-[#416F9D]">{r.status}</span>
                    </div>
                    <p className="mt-1 text-[#34495E]">
                      {r.shelterName} · {r.guestName} ({r.guests}) · {r.checkInDate}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenQr(r.confirmationCode)}
                        className="winter-cta inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium"
                      >
                        <QrCode className="h-3 w-3" />
                        <span>Show QR</span>
                      </button>
                      {isStaff &&
                        (['approved', 'checked_in', 'checked_out', 'rejected'] as const).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleReservationStatus(r.id, st)}
                              className="cursor-pointer rounded border border-[#DCE3EA] px-2 py-1 text-[11px] hover:bg-[#DCEEFF]"
                            >
                              {st.replace('_', ' ')}
                            </button>
                          )
                        )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#DCE3EA] bg-white p-6">
            <h2 className="font-display text-2xl font-semibold text-[#183451]">
              WarmKit Item Requests
            </h2>
            {snapshot.itemRequests.length === 0 ? (
              <p className="mt-3 text-xs text-[#34495E]">No winter essential requests yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-[#DCE3EA]">
                {snapshot.itemRequests.map((r) => (
                  <div key={r.id} className="py-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#183451]">
                        {r.quantity} × {r.itemName}
                      </span>
                      <span className="text-[#416F9D]">{r.status.replace(/_/g, ' ')}</span>
                    </div>
                    <p className="mt-1 text-[#34495E]">
                      {r.requesterName} · {r.phone} · {r.organisationName}
                    </p>
                    {isStaff && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(['approved', 'ready_for_collection', 'collected', 'rejected'] as const).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleItemReqStatus(r.id, st)}
                              className="cursor-pointer rounded border border-[#DCE3EA] px-2 py-1 text-[11px] hover:bg-[#DCEEFF]"
                            >
                              {st.replace(/_/g, ' ')}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            </section>
          </div>
        </div>
      )}

      {/* TAB: ADMIN VERIFICATION & DATA SOURCES */}
      {tab === 'admin_sources' && isAdmin && (
        <div className="mt-6 space-y-8">
          {/* Pending Organisations Review */}
          <section className="rounded-2xl border border-[#DCE3EA] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#416F9D]" />
                <h2 className="font-display text-2xl font-semibold text-[#183451]">
                  Organisation Verification Queue
                </h2>
              </div>
              <button
                type="button"
                onClick={handleFreshnessScan}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#A9CBE8] bg-[#F7FAFD] px-3 py-1.5 text-xs font-medium text-[#183451] hover:bg-[#DCEEFF]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Run freshness scan</span>
              </button>
            </div>

            <div className="mt-4 divide-y divide-[#DCE3EA]">
              {snapshot.organisations.map((org) => (
                <div
                  key={org.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div>
                    <p className="font-medium text-[#183451]">{org.name}</p>
                    <p className="text-[#34495E]">
                      {org.city}, {org.state} · {t.status[org.verificationStatus]}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleVerifyOrg(org.id, 'verified')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#416F9D] px-3 py-1.5 text-xs text-white hover:bg-[#183451]"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyOrg(org.id, 'rejected')}
                      className="cursor-pointer rounded-lg border border-[#DCE3EA] px-3 py-1.5 text-xs text-[#34495E] hover:bg-[#F5E5D0]"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Data Sources Registry */}
          <section className="rounded-2xl border border-[#DCE3EA] bg-white p-6">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-[#416F9D]" />
              <h2 className="font-display text-2xl font-semibold text-[#183451]">
                Connected Data Sources & Import History
              </h2>
            </div>

            <div className="mt-4 divide-y divide-[#DCE3EA]">
              {snapshot.dataSources.map((ds) => (
                <div key={ds.id} className="py-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[#183451]">{ds.name}</p>
                    <a
                      href={ds.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#416F9D] hover:text-[#183451]"
                    >
                      <span>Open source</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="mt-1 text-[#34495E]">
                    States: {ds.statesCovered.join(', ')} · API: {ds.apiAvailable ? 'Yes' : 'No (manual/file import)'} · Records imported: {ds.recordsImported}
                  </p>
                  <p className="mt-1 text-[#34495E]/85">{ds.importNotes}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Permitted JSON Import Tool */}
          <form onSubmit={handleImportDataset} className="frost-panel rounded-2xl p-6">
            <h2 className="font-display text-2xl font-semibold text-[#183451]">
              Import Permitted JSON Records
            </h2>
            <p className="mt-1 text-xs text-[#34495E]">
              Imported records are deduplicated automatically and saved with status{' '}
              <strong>Source-listed</strong> until admin review.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                type="text"
                placeholder="Official source name"
                value={impSource}
                onChange={(e) => setImpSource(e.target.value)}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
              <input
                required
                type="url"
                placeholder="https://..."
                value={impUrl}
                onChange={(e) => setImpUrl(e.target.value)}
                className="h-10 rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
            </div>
            <textarea
              required
              rows={4}
              placeholder='[{"name":"Shelter Name","address":"Street","city":"Hyderabad","state":"Telangana"}]'
              value={impJson}
              onChange={(e) => setImpJson(e.target.value)}
              className="mt-3 w-full rounded-lg border border-[#DCE3EA] bg-white p-3 font-mono text-xs"
            />
            <button
              type="submit"
              className="winter-cta mt-3 cursor-pointer rounded-lg px-5 py-2 text-xs font-medium"
            >
              Validate & import records
            </button>
          </form>
        </div>
      )}

      {/* TAB: AUDIT TRAIL */}
      {tab === 'audit' && isAdmin && (
        <div className="mt-6 divide-y divide-[#DCE3EA] rounded-2xl border border-[#DCE3EA] bg-white">
          {snapshot.auditLogs.map((log) => (
            <div key={log.id} className="px-5 py-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-medium text-[#183451]">{log.action}</span>
                <span className="font-mono tabular-nums text-[#34495E]">
                  {formatTimestamp(log.timestamp)}
                </span>
              </div>
              <p className="mt-1 text-[#34495E]">{log.summary}</p>
              <p className="mt-0.5 text-[11px] text-[#416F9D]">
                Actor: {log.actorName} ({log.actorRole})
              </p>
            </div>
          ))}
        </div>
      )}

      {/* QR Confirmation Modal */}
      {qrModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#183451]/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#DCE3EA] bg-white p-6 text-center shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="text-left">
                <p className="text-xs font-medium text-[#416F9D]">Stay Confirmation QR</p>
                <h3 className="font-mono text-xl font-semibold text-[#183451]">
                  {qrModal.code}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close QR modal"
                onClick={() => setQrModal(null)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#DCE3EA] text-[#183451] hover:bg-[#DCEEFF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={qrModal.qrDataUrl}
              alt={`QR code for reservation ${qrModal.code}`}
              className="mx-auto mt-4 h-52 w-52 rounded-xl border border-[#DCE3EA] bg-white p-2"
            />
            <p className="mt-3 text-sm font-medium text-[#183451]">{qrModal.shelterName}</p>
            <p className="mt-1 text-xs text-[#34495E]">
              {qrModal.guestName} · {qrModal.guests} guest(s) · {qrModal.checkInDate}
            </p>
            <p className="mt-1 text-xs font-medium text-[#416F9D]">
              Status: {qrModal.status.replace('_', ' ')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
