export interface SpecialUser {
  discord_id: string;
  status: 'black' | 'white';
  reason?: string | null;
  added_by?: string | null;
  created_at?: string;
  updated_at?: string;
  source?: 'database' | 'discord'; // Pour distinguer la source (table retard vs Discord ban)
  discord_info?: {
    id: string;
    username: string;
    discriminator: string;
    avatar?: {
      id: string;
      link: string;
      is_animated: boolean;
    };
    banner_color?: string | null;
    global_name?: string;
    badges?: string[];
    created_at?: string;
    accent_color?: string | null;
    raw?: {
      public_flags?: number;
      flags?: number;
    };
  };
}
