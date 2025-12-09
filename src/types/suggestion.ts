export interface Suggestion {
  id: number;
  user_id: string;
  user_name: string | null;
  thing_to_add: string | null;
  need_to_add_game: boolean;
  game_to_add: string | null;
  suggestion_type: 'cheat' | 'game' | 'other';
  archived: boolean;
  created_at: Date;
  updated_at: Date;
}

