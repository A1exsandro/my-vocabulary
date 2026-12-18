/**
 * Words and texts from the user's own AI (my-vocabulary#5), ported from
 * vocabulary-mobile src/features/words/ownAiWord.ts, phrases/ownAiPhrases.ts
 * and texts/ownAiText.ts: the app writes the request, the user takes it to
 * ChatGPT (or another AI) and pastes the answer back. The app never connects
 * to the AI, so it needs no key. Keep the requests the same as mobile.
 */

export type Translations = { en: string; pt: string; es: string }

export class OwnAiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "OwnAiError"
  }
}

/**
 * ChatGPT takes the request in its address and answers it at once. The
 * address is not documented: if it stops working, copying the request still does.
 */
export const chatGptUrl = (request: string) => `https://chatgpt.com/?q=${encodeURIComponent(request)}`

/** With none, the AI only translates the word. */
export const WORD_PHRASE_COUNTS = [0, 1, 3, 5, 10] as const
export const DEFAULT_PHRASE_COUNT = 3

/** "1 phrase", "3 phrases": a bare number after "phrases" reads as a list label, and a list comes back. */
const phraseCount = (count: number) => `exactly ${count} ${count === 1 ? "phrase" : "phrases"}`

const LANGUAGE_RULE = 'es is from Spain. pt is from Brazil, never Portugal: ônibus, "nós falamos" (not "falámos").'

/** The last ones only, so the answer stays short; repeated phrases are left out anyway. */
const MAX_AVOID = 3

const WORD_REQUEST_START = "For a language learner, the word"
const TEXT_REQUEST_START = "For a language learner, write"

/** Lowercase, without accents or extra spaces, to compare texts. */
const normalizeSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")

const clean = (value: unknown): string => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "")

/** A chat may show straight quotes as curly ones, which are not JSON. */
const straighten = (json: string) => json.replace(/[“”„]/g, '"')

const readObject = (json: string, read: (value: unknown) => string = clean): Translations | null => {
  for (const text of [json, straighten(json)]) {
    try {
      const data = JSON.parse(text.replace(/,\s*}$/, "}")) as Record<string, unknown>
      return { en: read(data.en), pt: read(data.pt), es: read(data.es) }
    } catch {
      // Try the next reading.
    }
  }
  return null
}

const requireAnswer = (answer: string) => {
  if (!answer.trim()) throw new OwnAiError("Nada para ler. Copie a resposta da IA primeiro.")
}

/** Other text in braces is not a phrase. */
const HAS_ENGLISH = /["“”„]en["“”„]\s*:/

/** Letters and digits only, to compare phrases written a little differently. */
const keyOf = (text: string) =>
  normalizeSearch(text)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()

/** Whether a phrase seems to use the word, in this or a close form ("make", "making"). */
export function usesWord(phrase: string, word: string): boolean {
  const tokens = keyOf(phrase).split(" ")
  return keyOf(word)
    .split(" ")
    .every((part) => {
      const stem = part.length > 3 ? part.replace(/[ey]$/, "") : part
      return tokens.some((token) => token.startsWith(stem))
    })
}

export type OwnAiPhrases = {
  /** Complete phrases, not repeated. */
  phrases: Translations[]
  incomplete: number
  repeated: number
  /** Phrases, among those kept, that may not use the word. */
  withoutWord: number
  /** Phrases past the number asked for, left out. */
  extra: number
}

/** The phrases of an answer, each read on its own, so text around the list does not lose the others. */
function collectPhrases(answer: string, word: string, existing: readonly string[], max: number): OwnAiPhrases {
  const objects = (answer.match(/\{[^{}]*\}/g) ?? []).filter((json) => HAS_ENGLISH.test(json))
  const cut = HAS_ENGLISH.test(/\{[^{}]*$/.exec(answer)?.[0] ?? "") ? 1 : 0

  const result: OwnAiPhrases = { phrases: [], incomplete: cut, repeated: 0, withoutWord: 0, extra: 0 }
  const seen = new Set(existing.map(keyOf).filter(Boolean))
  for (const json of objects) {
    const phrase = readObject(json)
    // The empty example of the request, which some AIs repeat.
    if (phrase && !phrase.en && !phrase.pt && !phrase.es) continue
    if (!phrase || !phrase.en || !phrase.pt || !phrase.es) {
      result.incomplete += 1
    } else if (seen.has(keyOf(phrase.en))) {
      result.repeated += 1
    } else if (result.phrases.length >= max) {
      // Some AIs send a whole list for "1 phrase": only the number asked for is kept.
      result.extra += 1
    } else {
      seen.add(keyOf(phrase.en))
      result.phrases.push(phrase)
      if (!usesWord(phrase.en, word)) result.withoutWord += 1
    }
  }
  return result
}

export type WordLanguage = "en" | "es" | "pt"

const LANGUAGE_NAMES: Record<WordLanguage, string> = { en: "English", es: "Spanish", pt: "Portuguese" }

/**
 * The request for a word typed in any of the three languages, with `count`
 * example phrases; `language` is null when the AI finds it out, as in mobile.
 */
export function buildWordRequest(
  text: string,
  language: WordLanguage | null,
  count: number,
  existing: readonly string[] = [],
): string {
  const avoid = existing
    .map((phrase) => phrase.trim())
    .filter(Boolean)
    .slice(-MAX_AVOID)
  const empty = '{"en":"","pt":"","es":""}'
  const phrases = `${phraseCount(count)} in simple English (A2–B1, 5 to 15 words${count > 1 ? ", varied" : ""}), translated`
  return [
    `${WORD_REQUEST_START} "${text.trim()}" (${language ? LANGUAGE_NAMES[language] : "English, Spanish or Portuguese"}).`,
    `Give its dictionary form, no article or "to", in en, es and pt${count > 0 ? `, and ${phrases}` : ""}.`,
    LANGUAGE_RULE,
    ...(count > 0 && avoid.length > 0 ? [`Not like: ${avoid.join(" | ")}`] : []),
    `Only a JSON code block: {"word":${empty}${count > 0 ? `,"phrases":[${empty}]` : ""}}`,
  ].join("\n")
}

export type OwnAiWord = OwnAiPhrases & { word: Translations }

const WORD_OBJECT = /["“”„]word["“”„]\s*:\s*(\{[^{}]*\})/g

/** Reads the word and the phrases of an answer; the phrases may be none. */
export function parseOwnAiWord(answer: string, max = Number.POSITIVE_INFINITY): OwnAiWord {
  requireAnswer(answer)
  // The last one with a word: some AIs repeat the empty example first.
  const word = [...answer.matchAll(WORD_OBJECT)]
    .map((match) => readObject(match[1]))
    .filter((found) => found?.en)
    .at(-1)
  if (!word) {
    throw new OwnAiError(
      answer.trimStart().startsWith(WORD_REQUEST_START)
        ? "Este é o pedido. Copie a resposta da IA e cole aqui."
        : "Nenhuma palavra encontrada no texto colado. Copie a resposta inteira da IA.",
    )
  }
  return { word, ...collectPhrases(answer.replace(WORD_OBJECT, ""), word.en, [], max) }
}

/** Kinds of text, one picked when the form opens, so texts are not all alike. */
export const TEXT_STYLES = [
  "a short story",
  "a description",
  "a diary entry",
  "a short letter to a friend",
  "practical tips",
  "a short news report",
] as const

export type TextStyle = (typeof TEXT_STYLES)[number]

export const pickStyle = (random: () => number = Math.random): TextStyle =>
  TEXT_STYLES[Math.min(TEXT_STYLES.length - 1, Math.floor(random() * TEXT_STYLES.length))]

const MAX_TITLE_LENGTH = 42

/** The first sentence, short, to name the texts the AI should not repeat. */
const textTitle = (englishText: string) => {
  const normalized = englishText.replace(/\s+/g, " ").trim()
  const firstSentence = normalized.split(/[.!?]/)[0]?.trim() || normalized
  return firstSentence.length <= MAX_TITLE_LENGTH ? firstSentence : `${firstSentence.slice(0, MAX_TITLE_LENGTH).trimEnd()}...`
}

type TextRequest = {
  theme: string
  style: TextStyle
  /** A word or phrase to use in the text, if any. */
  context?: string
  /** The English of the user's texts, not to repeat. */
  existing?: readonly string[]
}

export function buildTextRequest({ theme, style, context = "", existing = [] }: TextRequest): string {
  const avoid = existing
    .map((text) => (text.trim() ? textTitle(text) : ""))
    .filter(Boolean)
    .slice(-MAX_AVOID)
  const using = context.trim() ? `, using "${context.trim()}"` : ""
  return [
    `${TEXT_REQUEST_START} ${style} about "${theme.trim()}"${using}: 80 to 120 words in simple English (A2–B1), ` +
      "one or two paragraphs, translated.",
    LANGUAGE_RULE,
    ...(avoid.length > 0 ? [`Not about: ${avoid.join(" | ")}`] : []),
    'Only a JSON code block: {"en":"","pt":"","es":""}',
  ].join("\n")
}

/** Keeps the paragraphs, without the spaces around them. */
const cleanText = (value: unknown): string =>
  typeof value === "string"
    ? value
        .replace(/\r/g, "")
        .replace(/[ \t]+/g, " ")
        .replace(/ *\n */g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
    : ""

/** The text of an answer, in the languages it has. Throws when it has no English text. */
export function parseOwnAiText(answer: string): Translations {
  requireAnswer(answer)
  if (answer.trimStart().startsWith(TEXT_REQUEST_START)) {
    throw new OwnAiError("Este é o pedido. Copie a resposta da IA e cole aqui.")
  }
  // The last one: some AIs repeat the empty example first.
  const text = (answer.match(/\{[^{}]*\}/g) ?? [])
    .filter((json) => HAS_ENGLISH.test(json))
    .map((json) => readObject(json, cleanText))
    .filter((found): found is Translations => Boolean(found?.en))
    .at(-1)
  if (!text) {
    throw new OwnAiError("Nenhum texto encontrado no texto colado. Copie a resposta inteira da IA.")
  }
  return text
}
