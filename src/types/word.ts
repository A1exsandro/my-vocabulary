import type { Phrase } from "./phrase";

export interface Word {
  id: string;
  english: string;
  portuguese: string;
  spanish?: string | null;
  phrases: Phrase[]; 
  imageUrl: string;
  audioUrl: string;
  spanishAudioUrl?: string | null;
  categoryIds?: string[];
  userId: string
}
