export interface Review {
  id: string; // UUID
  user_id: string | null; // UUID référence vers users
  message: string;
  note: number;
  created_at: string;
  updated_at: string;
}
