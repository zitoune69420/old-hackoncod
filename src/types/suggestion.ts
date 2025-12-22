export interface Suggestion {
  id: string; // UUID
  user_id: string; // UUID référence vers users
  subject: string | null; // anciennement thing_to_add
  game: string | null; // anciennement game_to_add
  type: string | null; // anciennement suggestion_type
  archived: boolean;
  created_at: string;
  updated_at: string;
}

