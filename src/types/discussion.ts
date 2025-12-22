export interface Discussion {
  id: string; // UUID
  user_id: string | null; // UUID référence vers users
  title: string | null;
  content: string | null;
  pinned: boolean;
  created_at: string;
  updated_at: string;
}
