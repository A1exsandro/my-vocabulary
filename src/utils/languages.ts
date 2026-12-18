/**
 * The three languages of a card, as in vocabulary-mobile src/translation/languages.ts:
 * English and Spanish are studied, Portuguese is the user's (my-vocabulary#1).
 */
export type StudyLanguage = "en" | "es" | "pt"

export const STUDY_LANGUAGES: readonly StudyLanguage[] = ["en", "es", "pt"]

export const LANGUAGE_NAMES: Record<StudyLanguage, string> = {
  en: "Inglês",
  es: "Espanhol",
  pt: "Português",
}

/** Browser voices, used when the API has no audio in a language (Portuguese has none). */
const SPEECH_LANGS: Record<StudyLanguage, string> = {
  en: "en-US",
  es: "es-ES",
  pt: "pt-BR",
}

/** One item's text in each language; missing translations are null or empty. */
export type LanguageTexts = Record<StudyLanguage, string | null | undefined>

/** Languages an item has text in. English is always first. */
export const availableLanguages = (texts: LanguageTexts): StudyLanguage[] =>
  STUDY_LANGUAGES.filter((language) => Boolean(texts[language]?.trim()))

/** The language an item shows when `wanted` is asked for: English when it has no text in it. */
export const shownLanguage = (texts: LanguageTexts, wanted: StudyLanguage): StudyLanguage =>
  texts[wanted]?.trim() ? wanted : "en"

/**
 * Plays an item in a language: the API audio when there is one, else the
 * browser voice. Resolves false when neither can play.
 */
export const playInLanguage = async (
  url: string | null | undefined,
  text: string,
  language: StudyLanguage,
): Promise<boolean> => {
  if (url) {
    try {
      await new Audio(url).play()
      return true
    } catch {
      // Expired or unreachable audio: fall back to the browser voice.
    }
  }

  if (!text.trim() || typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false
  }

  // Many Linux browsers have no voice for some languages; without one, nothing would play.
  const prefix = SPEECH_LANGS[language].slice(0, 2)
  const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith(prefix))
  if (!voice) {
    return false
  }

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = SPEECH_LANGS[language]
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
  return true
}
