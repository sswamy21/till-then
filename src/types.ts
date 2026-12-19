export type ThemeId =
  | 'sunset'
  | 'rose'
  | 'ocean'
  | 'sage'
  | 'lavender'
  | 'honey'
  | 'berry'
  | 'midnight';

export interface CoupleSpace {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface SpaceMember {
  space_id: string;
  user_id: string;
  display_name: string;
  joined_at: string;
}

export interface Countdown {
  id: string;
  space_id: string;
  title: string;
  target_date: string; // ISO string
  is_all_day: boolean;
  emoji: string;
  theme_id: ThemeId;
  note: string | null;
  is_pinned: boolean;
  created_by: string;
  created_by_name: string;
  created_at: string;
  updated_at: string;
}

export interface CountdownInput {
  title: string;
  target_date: string;
  is_all_day: boolean;
  emoji: string;
  theme_id: ThemeId;
  note: string | null;
  is_pinned: boolean;
}

export type BackendMode = 'supabase' | 'demo';

export interface AppSessionState {
  mode: BackendMode;
  userId: string;
  userEmail: string | null;
  isAnonymous: boolean;
  displayName: string;
  space: CoupleSpace | null;
  members: SpaceMember[];
  countdowns: Countdown[];
}
