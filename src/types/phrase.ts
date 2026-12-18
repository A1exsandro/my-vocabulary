export interface Phrase {
  id: string
  text: string
  audioUrl: string
  translation: string
  spanish?: string | null
  spanishAudioUrl?: string | null
}