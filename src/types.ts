export type MemberId = 'me' | 'partner';

export interface AppSettings {
  anniversary_date: string;
  next_meet_date: string;
  next_meet_label: string;
}

export interface MemberProfile {
  id: MemberId;
  name: string;
  city: string;
  timezone: string;
  lat: number;
  lng: number;
  temp: number | null;
  weather_code: number | null;
  is_day: number;
  status: string;
  status_note: string;
  updated_at: string;
}

export interface PokeRecord {
  id: number;
  from_id: MemberId;
  message: string;
  created_at: string;
}

export interface PokeStats {
  total: number;
  latest: PokeRecord | null;
  recent: PokeRecord[];
}

export interface MealComment {
  id: number;
  post_id: number;
  member_id: MemberId;
  content: string;
  created_at: string;
}

export interface MealPost {
  id: number;
  member_id: MemberId;
  photo_url: string;
  caption: string;
  place_name: string;
  place_address: string;
  lat: number | null;
  lng: number | null;
  created_at: string;
  comments: MealComment[];
}

export type ChecklistCategory = 'food' | 'date' | 'movie' | 'wish';

export interface SharedItem {
  id: number;
  category: ChecklistCategory;
  title: string;
  note: string;
  completed: boolean;
  created_by: MemberId;
  created_at: string;
}

export type QuoteSpeaker = 'me' | 'partner' | 'both';

export interface SweetQuote {
  id: number;
  speaker: QuoteSpeaker;
  content: string;
  created_at: string;
}

export type ChronicleTag = 'INIT' | 'FEAT' | 'FIX' | 'MILESTONE';

export interface ChronicleEntry {
  id: number;
  version: string;
  tag: ChronicleTag;
  event_date: string;
  title: string;
  content: string;
  photo_url: string;
  created_by: MemberId;
  created_at: string;
}

export interface BootstrapPayload {
  settings: AppSettings;
  members: MemberProfile[];
  pokeStats: PokeStats;
  meals: MealPost[];
  sharedItems: SharedItem[];
  quotes: SweetQuote[];
  chronicles: ChronicleEntry[];
}

export interface PlaceCandidate {
  name: string;
  address: string;
  lat: number;
  lng: number;
}
