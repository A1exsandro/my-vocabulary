export interface TextEntry {
  id: string
  userId: string
  english: string
  portuguese: string
  spanish?: string | null
  audioUrl?: string | null
  spanishAudioUrl?: string | null
}
