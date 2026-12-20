import { useEffect, useState } from 'react';
import { Languages, PhoneCall, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { extractDialablePhone, isSpeechSupported, speakText, stopSpeech } from '../lib/speech.ts';
import type { LanguageCode } from '../types.ts';
import type { Translations } from '../i18n/translations.ts';

interface WarmConnectPageProps {
  t: Translations;
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
}

const HELPLINES = [
  { city: 'Delhi (DUSIB Rain Basera Control Room)', number: '14461 / WhatsApp 9871013284' },
  { city: 'Chennai (Greater Chennai Corporation)', number: '1913' },
  { city: 'Mumbai (BMC 24×7 Civic Helpline)', number: '1916' },
  { city: 'Hyderabad (GHMC Call Centre)', number: '040-21111111' },
  { city: 'Goonj Head Office (Toll-Free)', number: '1800 202 9012' },
];

export function WarmConnectPage({ t, lang, onChangeLang }: WarmConnectPageProps) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const handleToggleSpeech = () => {
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
      return;
    }
    const text = [
      t.warmconnect.instructionsTitle,
      t.warmconnect.instruction1,
      t.warmconnect.instruction2,
      t.warmconnect.instruction3,
      t.warmconnect.instruction4,
    ].join('. ');
    setSpeaking(true);
    speakText(text, lang, () => setSpeaking(false));
  };
  const options: Array<{ code: LanguageCode; label: string; native: string; sample: string }> = [
    {
      code: 'en',
      label: 'English',
      native: 'English',
      sample: 'Find Warmth. Share Kindness. Verified addresses separated from live availability.',
    },
    {
      code: 'hi',
      label: 'Hindi',
      native: 'हिन्दी',
      sample: 'गर्माहट खोजें। दया बाँटें। सत्यापित पते और लाइव उपलब्धता स्पष्ट रूप से अलग दिखाए जाते हैं।',
    },
    {
      code: 'te',
      label: 'Telugu',
      native: 'తెలుగు',
      sample: 'వెచ్చదనాన్ని పొందండి. దయను పంచండి. ధృవీకరించిన చిరునామాలు మరియు లైవ్ లభ్యత వేరుగా చూపబడతాయి.',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl font-semibold text-[#183451] sm:text-5xl">
          {t.warmconnect.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#34495E] sm:text-base">
          {t.warmconnect.subtitle}
        </p>
      </div>

      {/* Language Selector */}
      <section className="mt-8">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#183451]">
          <Languages className="h-4 w-4 text-[#416F9D]" />
          <span>{t.warmconnect.selectLanguage}</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
          {options.map((opt) => {
            const active = lang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => onChangeLang(opt.code)}
                className={`cursor-pointer rounded-2xl border p-6 text-left transition-all ${
                  active
                    ? 'border-[#416F9D] bg-[#DCEEFF]/70 shadow-md'
                    : 'border-[#DCE3EA] bg-white hover:border-[#A9CBE8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-2xl font-semibold text-[#183451]">
                    {opt.native}
                  </span>
                  <span className="text-xs font-medium text-[#416F9D]">
                    {active ? 'Selected' : opt.label}
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#34495E]">
                  {opt.sample}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#DCE3EA] bg-white p-4 text-xs leading-relaxed text-[#34495E]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#416F9D]" />
          <span>{t.warmconnect.reviewNote}</span>
        </div>
      </section>

      {/* Essential Winter Support Instructions */}
      <section className="frost-panel mt-10 rounded-2xl p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-3xl font-semibold text-[#183451]">
            {t.warmconnect.instructionsTitle}
          </h2>
          {isSpeechSupported() && (
            <button
              type="button"
              onClick={handleToggleSpeech}
              className="winter-cta inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium"
            >
              {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{speaking ? 'Stop reading' : 'Read aloud'}</span>
            </button>
          )}
        </div>
        <ol className="mt-5 space-y-4 text-sm leading-relaxed text-[#34495E]">
          <li className="border-b border-[#DCE3EA] pb-3">{t.warmconnect.instruction1}</li>
          <li className="border-b border-[#DCE3EA] pb-3">{t.warmconnect.instruction2}</li>
          <li className="border-b border-[#DCE3EA] pb-3">{t.warmconnect.instruction3}</li>
          <li>{t.warmconnect.instruction4}</li>
        </ol>
      </section>

      {/* Official Helplines */}
      <section className="mt-10">
        <div className="flex items-center gap-2">
          <PhoneCall className="h-4 w-4 text-[#416F9D]" />
          <h2 className="font-display text-3xl font-semibold text-[#183451]">
            {t.warmconnect.helplinesTitle}
          </h2>
        </div>

        <div className="mt-4 divide-y divide-[#DCE3EA] rounded-2xl border border-[#DCE3EA] bg-white">
          {HELPLINES.map((row) => {
            const dial = extractDialablePhone(row.number);
            return (
              <div
                key={row.city}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-sm"
              >
                <span className="text-[#34495E]">{row.city}</span>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-medium tabular-nums text-[#183451]">
                    {row.number}
                  </span>
                  {dial && (
                    <a
                      href={`tel:${dial}`}
                      className="rounded-lg border border-[#A9CBE8] bg-[#DCEEFF]/70 px-3 py-1 text-xs font-medium text-[#183451] hover:bg-[#A9CBE8]"
                    >
                      Call
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
