import { LANGUAGE_NAMES, STUDY_LANGUAGES, type StudyLanguage } from "../utils/languages"
import FlagIcon from "./FlagIcon"

type LanguageFlagsProps = {
  value: StudyLanguage
  available: readonly StudyLanguage[]
  onChange: (language: StudyLanguage) => void
  className?: string
}

/**
 * Flags that switch the language a card shows, as in vocabulary-mobile
 * LanguageFlags.tsx. Languages without text are disabled. Choosing a flag only
 * switches the text; the listen button plays it.
 */
const LanguageFlags = ({ value, available, onChange, className = "" }: LanguageFlagsProps) => (
  <div role="radiogroup" aria-label="Idioma do card" className={`flex items-center gap-1 ${className}`}>
    {STUDY_LANGUAGES.map((language) => {
      const selected = language === value
      const enabled = available.includes(language)
      return (
        <button
          key={language}
          type="button"
          role="radio"
          aria-checked={selected}
          aria-label={LANGUAGE_NAMES[language]}
          title={LANGUAGE_NAMES[language]}
          disabled={!enabled}
          onClick={(event) => {
            event.stopPropagation()
            onChange(language)
          }}
          className={`rounded-md border-2 p-0.5 leading-none transition ${
            selected ? "border-blue-500 bg-blue-50" : "border-transparent hover:bg-white/20"
          } disabled:cursor-not-allowed disabled:opacity-25`}
        >
          <FlagIcon language={language} className="block h-4 w-6 rounded-sm" />
        </button>
      )
    })}
  </div>
)

export default LanguageFlags
