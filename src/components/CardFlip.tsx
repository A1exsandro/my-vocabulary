import { useEffect, useState } from "react"
import { toast } from "react-toastify"
import { CiEdit } from "react-icons/ci"
import { MdDeleteOutline } from "react-icons/md"
import { PiSpeakerHigh } from "react-icons/pi"
import type { Phrase } from "../types/phrase"
import type { Word } from "../types/word"
import {
  availableLanguages,
  playInLanguage,
  shownLanguage,
  type LanguageTexts,
  type StudyLanguage,
} from "../utils/languages"
import LanguageFlags from "./LanguageFlags"

const wordTexts = (word: Word): LanguageTexts => ({
  en: word.english,
  es: word.spanish,
  pt: word.portuguese,
})

const phraseTexts = (phrase: Phrase): LanguageTexts => ({
  en: phrase.text,
  es: phrase.spanish,
  pt: phrase.translation,
})

/** The API has audio in English and Spanish; Portuguese uses the browser voice. */
const audioUrlIn = (
  language: StudyLanguage,
  item: { audioUrl?: string | null; spanishAudioUrl?: string | null },
) => (language === "en" ? item.audioUrl : language === "es" ? item.spanishAudioUrl : null)

interface CardProps {
  word: Word
  userId: string
  categoryId: string
  onEdit: (word: Word) => void
  onWordDeleted: (wordId: string) => Promise<void>
}

const CardFlip = ({ word, userId, categoryId, onEdit, onWordDeleted }: CardProps) => {
  const [flipped, setFlipped] = useState(false)
  // The language asked for; a card without text in it shows English, as in mobile.
  const [wantedLanguage, setWantedLanguage] = useState<StudyLanguage>("en")
  const [editedWord, setEditedWord] = useState(word)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    setEditedWord(word)
  }, [word])

  const texts = wordTexts(editedWord)
  const language = shownLanguage(texts, wantedLanguage)
  const shownWord = texts[language] ?? editedWord.english

  const playAudio = async (
    e: React.MouseEvent<HTMLElement>,
    url: string | null | undefined,
    text: string,
    audioLanguage: StudyLanguage,
  ) => {
    e.stopPropagation()

    if (!(await playInLanguage(url, text, audioLanguage))) {
      toast.warning("Áudio indisponível para este item.")
    }
  }

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation()

    if (!userId || !categoryId) {
      toast.error("Usuário ou categoria inválidos.")
      return
    }

    onEdit(editedWord)
  }

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation()

    if (!userId) {
      toast.error("Usuário inválido.")
      return
    }

    const confirmDelete = window.confirm(`Deseja excluir a palavra "${editedWord.english}"?`)
    if (!confirmDelete) return

    setIsSubmitting(true)
    try {
      await onWordDeleted(editedWord.id)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="w-full aspect-5/8 perspective"
      onClick={() => setFlipped((current) => !current)}
    >
      <div
        className={`relative w-full h-full transition-transform duration-500 transform-style ${
          flipped ? "rotate-y-180" : ""
        }`}
      >
        <div className="absolute w-full h-full backface-hidden rounded-xl overflow-hidden shadow-lg bg-gray-200">
          {editedWord.imageUrl ? (
            <img
              src={editedWord.imageUrl}
              alt={editedWord.english}
              className="w-full h-full object-cover transition duration-700 ease-in-out hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-linear-to-l from-gray-900 to-blue-800 text-white p-6 text-center font-semibold">
              {editedWord.english}
            </div>
          )}

          <div className="absolute bottom-0 left-0 w-full p-2 flex justify-around bg-black/20">
            <button
              onClick={(e) => playAudio(e, audioUrlIn(language, editedWord), shownWord, language)}
              className="px-4 py-2 hover:bg-gray-500 text-sm rounded disabled:opacity-50"
              disabled={isSubmitting}
              aria-label="Ouvir"
            >
              <PiSpeakerHigh className="text-amber-50" />
            </button>
          </div>
        </div>

        <div
          className="absolute w-full h-full backface-hidden rotate-y-180 rounded-xl bg-gray-900 text-white p-3 sm:p-4 flex flex-col items-center text-center shadow-lg overflow-hidden"
          onMouseEnter={(e) => {
            e.stopPropagation()
          }}
          onMouseLeave={(e) => {
            e.stopPropagation()
          }}
        >
          <div className="w-full px-1 mt-5 flex items-center justify-center gap-1">
            <p className="text-[clamp(0.85rem,2.3vw,1.125rem)] font-semibold leading-tight break-words">
              {shownWord}
            </p>
            <button
              onClick={(e) => playAudio(e, audioUrlIn(language, editedWord), shownWord, language)}
              className="p-1.5 hover:bg-gray-700 rounded shrink-0"
              aria-label="Ouvir"
            >
              <PiSpeakerHigh />
            </button>
          </div>

          <div className="mt-3 mb-12 w-full flex-1 overflow-y-auto px-1 lg:px-3 flex flex-col items-center justify-center">
            {editedWord.phrases.length > 0 ? (
              editedWord.phrases.map((phrase: Phrase) => {
                // A phrase without text in the card's language stays in English, as in mobile.
                const phraseLanguage = shownLanguage(phraseTexts(phrase), language)
                const phraseText = phraseTexts(phrase)[phraseLanguage] ?? phrase.text
                return (
                  <div
                    key={phrase.id}
                    onClick={(e) => playAudio(e, audioUrlIn(phraseLanguage, phrase), phraseText, phraseLanguage)}
                    className="text-[clamp(0.62rem,1.7vw,0.72rem)] my-1.5 hover:cursor-pointer break-words text-center max-w-[95%] lg:max-w-[88%] leading-tight"
                  >
                    <div>{phraseText}</div>
                  </div>
                )
              })
            ) : (
              <p className="text-xs text-gray-300">Nenhuma frase disponível.</p>
            )}
          </div>

          <div className="absolute bottom-0 left-0 w-full flex justify-around items-center p-3">
            <button
              onClick={handleEdit}
              disabled={isSubmitting}
              className="px-4 py-2 hover:bg-gray-700 text-sm rounded disabled:opacity-50"
            >
              <CiEdit />
            </button>

            <button
              onClick={handleDelete}
              disabled={isSubmitting}
              className="px-4 py-2 hover:bg-gray-700 text-sm rounded disabled:opacity-50"
            >
              <MdDeleteOutline />
            </button>

            <LanguageFlags
              value={language}
              available={availableLanguages(texts)}
              onChange={setWantedLanguage}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default CardFlip
