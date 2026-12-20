import type { LanguageCode } from '../types.ts';

const LANG_LOCALE: Record<LanguageCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  te: 'te-IN',
};

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeech(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakText(
  text: string,
  lang: LanguageCode,
  onEnd?: () => void
): boolean {
  if (!isSpeechSupported() || !text.trim()) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANG_LOCALE[lang] || 'en-IN';
    utterance.rate = 0.94;
    utterance.pitch = 1;
    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}

/**
 * Extracts the first dialable phone / helpline number (e.g. "14461", "1913", "040-21111111")
 * so mobile users can tap to call directly.
 */
export function extractDialablePhone(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const match = raw.match(/\+?\d[\d\s-]{3,15}\d/);
  if (!match) return null;
  const cleaned = match[0].replace(/[\s-]/g, '');
  return cleaned.length >= 4 ? cleaned : null;
}
