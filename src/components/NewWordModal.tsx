import { useState } from "react"
import { toast } from "react-toastify"
import { Bot, Copy, ExternalLink, PencilLine, Plus, Sparkles, X } from "lucide-react"
import CreateItemModal from "./CreateItemModal"
import FlagIcon from "./FlagIcon"
import type { CreateWordPayload, WordPhraseInput } from "../service/wordApi"
import {
  DEFAULT_PHRASE_COUNT,
  WORD_PHRASE_COUNTS,
  buildWordRequest,
  chatGptUrl,
  parseOwnAiWord,
  type OwnAiWord,
  type WordLanguage,
} from "../utils/ownAi"
import { LANGUAGE_NAMES, type StudyLanguage } from "../utils/languages"

/** The language the word is typed in: the AI finds it out when none is chosen. */
const ASKED_LANGUAGES: readonly WordLanguage[] = ["en", "es", "pt"]

/**
 * A new word with the app AI (OpenRouter, on the server), the user's own AI
 * (ChatGPT, copy and paste, as vocabulary-mobile does) or by hand
 * (my-vocabulary#5). The last two fill the same form to review before saving.
 */
type CreateMode = "app" | "own" | "manual"

export type NewWordSubmit = Omit<CreateWordPayload, "userId" | "categoryId">

type NewWordModalProps = {
  isOpen: boolean
  onClose: () => void
  onSubmit: (word: NewWordSubmit) => void
}

const MODES: Array<{ mode: CreateMode; label: string; hint: string; icon: typeof Sparkles }> = [
  { mode: "app", label: "IA do app", hint: "A IA do app corrige, traduz e cria as frases.", icon: Sparkles },
  { mode: "own", label: "Sua IA", hint: "Pergunte ao ChatGPT e cole a resposta aqui.", icon: Bot },
  { mode: "manual", label: "Manual", hint: "Você escreve a palavra e as frases.", icon: PencilLine },
]

const EMPTY_PHRASE: WordPhraseInput = { english: "", portuguese: "", spanish: "" }

const inputClass = "border w-full p-2 rounded"

const LanguageInput = ({
  language,
  label,
  value,
  onChange,
  placeholder,
}: {
  language: StudyLanguage
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) => (
  <label className="block">
    <span className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
      <FlagIcon language={language} /> {label}
    </span>
    <input value={value} onChange={(event) => onChange(event.target.value)} className={inputClass} placeholder={placeholder} />
  </label>
)

/** What the answer left out, so the user knows why fewer phrases came. */
const answerNotes = (answer: OwnAiWord) =>
  [
    answer.incomplete > 0 && `${answer.incomplete} frase(s) incompleta(s) ficaram de fora.`,
    answer.repeated > 0 && `${answer.repeated} frase(s) repetida(s) ficaram de fora.`,
    answer.extra > 0 && `${answer.extra} frase(s) além do pedido ficaram de fora.`,
    answer.withoutWord > 0 && `${answer.withoutWord} frase(s) talvez não usem a palavra: confira.`,
  ].filter((note): note is string => Boolean(note))

const NewWordModal = ({ isOpen, onClose, onSubmit }: NewWordModalProps) => {
  const [mode, setMode] = useState<CreateMode>("app")
  const [english, setEnglish] = useState("")
  const [portuguese, setPortuguese] = useState("")
  const [spanish, setSpanish] = useState("")
  const [phrases, setPhrases] = useState<WordPhraseInput[]>([])
  // The word asked to the AI, in any of the three languages; the answer fills the form.
  const [asked, setAsked] = useState("")
  const [askedLanguage, setAskedLanguage] = useState<WordLanguage | null>(null)
  const [phraseCount, setPhraseCount] = useState<number>(DEFAULT_PHRASE_COUNT)
  const [answer, setAnswer] = useState("")
  const [notes, setNotes] = useState<string[]>([])

  const reset = () => {
    setMode("app")
    setEnglish("")
    setPortuguese("")
    setSpanish("")
    setPhrases([])
    setAsked("")
    setAskedLanguage(null)
    setPhraseCount(DEFAULT_PHRASE_COUNT)
    setAnswer("")
    setNotes([])
  }

  const close = () => {
    reset()
    onClose()
  }

  const request = buildWordRequest(asked, askedLanguage, phraseCount)

  const copyRequest = async () => {
    try {
      await navigator.clipboard.writeText(request)
      toast.success("Pedido copiado. Cole na sua IA.")
    } catch {
      toast.error("Não foi possível copiar o pedido.")
    }
  }

  const readAnswer = () => {
    try {
      const result = parseOwnAiWord(answer, phraseCount)
      setEnglish(result.word.en)
      setPortuguese(result.word.pt)
      setSpanish(result.word.es)
      setPhrases(result.phrases.map((phrase) => ({ english: phrase.en, portuguese: phrase.pt, spanish: phrase.es })))
      setNotes(answerNotes(result))
      toast.success("Resposta lida. Revise antes de salvar.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível ler a resposta.")
    }
  }

  const updatePhrase = (index: number, field: keyof WordPhraseInput, value: string) =>
    setPhrases((current) => current.map((phrase, i) => (i === index ? { ...phrase, [field]: value } : phrase)))

  const submit = () => {
    const word: NewWordSubmit =
      mode === "app"
        ? { english: english.trim(), spanish: spanish.trim() }
        : {
            english: english.trim(),
            portuguese: portuguese.trim(),
            spanish: spanish.trim(),
            phrases: phrases
              .map((phrase) => ({
                english: phrase.english.trim(),
                portuguese: phrase.portuguese.trim(),
                spanish: phrase.spanish.trim(),
              }))
              .filter((phrase) => phrase.english),
          }
    reset()
    onSubmit(word)
  }

  const canSave = mode === "app" ? Boolean(english.trim()) : Boolean(english.trim() && portuguese.trim())

  return (
    <CreateItemModal
      title="Nova Palavra"
      isOpen={isOpen}
      onConfirm={submit}
      onClose={close}
      confirmLabel={mode === "app" ? "Criar com IA do app" : "Salvar palavra"}
      isConfirmDisabled={!canSave}
    >
      <div className="space-y-4">
        <div role="radiogroup" aria-label="Como criar" className="grid grid-cols-3 gap-2">
          {MODES.map(({ mode: option, label, icon: Icon }) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={mode === option}
              onClick={() => setMode(option)}
              className={`flex items-center justify-center gap-2 rounded border px-3 py-2 text-sm font-medium transition ${
                mode === option ? "border-blue-600 bg-blue-50 text-blue-800" : "border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
        <p className="text-sm text-gray-500">{MODES.find((item) => item.mode === mode)?.hint}</p>

        {mode === "app" && (
          <div className="space-y-3">
            <LanguageInput language="en" label="Inglês" value={english} onChange={setEnglish} placeholder="Digite a palavra" />
            <LanguageInput
              language="es"
              label="Espanhol (opcional, a IA também traduz)"
              value={spanish}
              onChange={setSpanish}
              placeholder="Por ejemplo: cuaderno"
            />
          </div>
        )}

        {mode === "own" && (
          <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <label className="block">
                <span className="block text-sm font-medium text-gray-700 mb-1">Palavra (em inglês, espanhol ou português)</span>
                <input
                  value={asked}
                  onChange={(event) => setAsked(event.target.value)}
                  className={inputClass}
                  placeholder="Ex.: notebook, cuaderno, caderno"
                />
              </label>
              <label className="block">
                <span className="block text-sm font-medium text-gray-700 mb-1">Frases</span>
                <select
                  value={phraseCount}
                  onChange={(event) => setPhraseCount(Number(event.target.value))}
                  className="border p-2 rounded w-full"
                >
                  {WORD_PHRASE_COUNTS.map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div role="radiogroup" aria-label="Idioma da palavra" className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-gray-700">Idioma:</span>
              <button
                type="button"
                role="radio"
                aria-checked={askedLanguage === null}
                onClick={() => setAskedLanguage(null)}
                className={`rounded border px-2 py-1 ${askedLanguage === null ? "border-blue-600 bg-blue-50 text-blue-800" : "border-gray-300 bg-white"}`}
              >
                Automático
              </button>
              {ASKED_LANGUAGES.map((language) => (
                <button
                  key={language}
                  type="button"
                  role="radio"
                  aria-checked={askedLanguage === language}
                  aria-label={LANGUAGE_NAMES[language]}
                  title={LANGUAGE_NAMES[language]}
                  onClick={() => setAskedLanguage(language)}
                  className={`rounded border-2 p-0.5 ${askedLanguage === language ? "border-blue-600 bg-blue-50" : "border-transparent"}`}
                >
                  <FlagIcon language={language} className="block h-4 w-6 rounded-sm" />
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={asked.trim() ? chatGptUrl(request) : undefined}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={!asked.trim()}
                className={`inline-flex items-center gap-2 rounded bg-gray-900 px-3 py-2 text-sm text-white ${
                  asked.trim() ? "hover:bg-gray-700" : "pointer-events-none opacity-50"
                }`}
              >
                <ExternalLink size={16} /> Abrir no ChatGPT
              </a>
              <button
                type="button"
                onClick={() => void copyRequest()}
                disabled={!asked.trim()}
                className="inline-flex items-center gap-2 rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 disabled:opacity-50"
              >
                <Copy size={16} /> Copiar pedido (outra IA)
              </button>
            </div>
            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">Resposta da IA</span>
              <textarea
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                className="border w-full p-2 rounded min-h-28 font-mono text-xs"
                placeholder="Cole aqui a resposta inteira da IA."
              />
            </label>
            <button
              type="button"
              onClick={readAnswer}
              disabled={!answer.trim()}
              className="rounded bg-blue-700 px-3 py-2 text-sm text-white disabled:opacity-50"
            >
              Ler resposta
            </button>
            {notes.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-amber-700">
                {notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {mode !== "app" && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <LanguageInput language="en" label="Inglês" value={english} onChange={setEnglish} />
              <LanguageInput language="pt" label="Português" value={portuguese} onChange={setPortuguese} />
              <LanguageInput language="es" label="Espanhol" value={spanish} onChange={setSpanish} />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Frases</p>
              {phrases.length === 0 && <p className="text-xs text-gray-500">Nenhuma frase. Elas são opcionais.</p>}
              {phrases.map((phrase, index) => (
                <div key={index} className="grid gap-2 rounded border border-gray-200 p-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                  {(["english", "portuguese", "spanish"] as const).map((field) => (
                    <input
                      key={field}
                      value={phrase[field]}
                      onChange={(event) => updatePhrase(index, field, event.target.value)}
                      className="border p-1.5 rounded text-sm"
                      placeholder={field === "english" ? "Inglês" : field === "portuguese" ? "Português" : "Espanhol"}
                      aria-label={`Frase ${index + 1}: ${field}`}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => setPhrases((current) => current.filter((_, i) => i !== index))}
                    className="rounded p-1.5 text-gray-500 hover:bg-gray-100"
                    aria-label={`Remover frase ${index + 1}`}
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setPhrases((current) => [...current, { ...EMPTY_PHRASE }])}
                className="inline-flex items-center gap-1 text-sm text-blue-700 hover:text-blue-900"
              >
                <Plus size={16} /> Adicionar frase
              </button>
            </div>
          </div>
        )}
      </div>
    </CreateItemModal>
  )
}

export default NewWordModal
