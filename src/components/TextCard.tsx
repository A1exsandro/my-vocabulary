import { Pencil, Trash2, Volume2 } from "lucide-react"
import { useState } from "react"
import { toast } from "react-toastify"
import type { TextEntry } from "../types/text"
import {
  LANGUAGE_NAMES,
  availableLanguages,
  playInLanguage,
  shownLanguage,
  type LanguageTexts,
  type StudyLanguage,
} from "../utils/languages"
import LanguageFlags from "./LanguageFlags"

type TextCardProps = {
  text: TextEntry
  onDelete: (textId: string) => void
  onEdit: (text: TextEntry) => void
}

const MAX_TITLE_LENGTH = 42

const buildCardTitle = (englishText: string) => {
  const normalized = englishText.replace(/\s+/g, " ").trim()
  if (!normalized) {
    return "Reading Practice"
  }

  const firstSentence = normalized.split(/[.!?]/)[0]?.trim() || normalized
  if (firstSentence.length <= MAX_TITLE_LENGTH) {
    return firstSentence
  }

  return `${firstSentence.slice(0, MAX_TITLE_LENGTH).trimEnd()}...`
}

const TextCard = ({ text, onDelete, onEdit }: TextCardProps) => {
  // The language asked for; a text without it shows English, as in mobile.
  const [wantedLanguage, setWantedLanguage] = useState<StudyLanguage>("en")
  const texts: LanguageTexts = { en: text.english, es: text.spanish, pt: text.portuguese }
  const language = shownLanguage(texts, wantedLanguage)
  const shownText = texts[language] ?? text.english
  const cardTitle = buildCardTitle(shownText)
  const audioUrl = language === "en" ? text.audioUrl : language === "es" ? text.spanishAudioUrl : null

  const handlePlayAudio = async () => {
    if (!(await playInLanguage(audioUrl, shownText, language))) {
      toast.warning("Áudio indisponível para este texto.")
    }
  }

  return (
    <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="bg-linear-to-r from-slate-900 to-blue-800 px-5 py-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-blue-100">{LANGUAGE_NAMES[language]}</p>
            <h3 className="mt-1 text-lg font-semibold leading-tight">{cardTitle}</h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(text)}
              className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
              aria-label="Editar texto"
            >
              <Pencil size={18} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(text.id)}
              className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
              aria-label="Excluir texto"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-5 py-5">
        <div className="flex items-center justify-between gap-3">
          <LanguageFlags value={language} available={availableLanguages(texts)} onChange={setWantedLanguage} />
          <button
            type="button"
            onClick={handlePlayAudio}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
          >
            <Volume2 size={16} />
            Ouvir
          </button>
        </div>
        <p className="whitespace-pre-line leading-7 text-slate-900">{shownText}</p>
      </div>
    </article>
  )
}

export default TextCard
