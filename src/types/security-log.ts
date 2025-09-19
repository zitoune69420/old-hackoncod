export interface SecurityLog {
  id: number;
  action_type: string;
  action_id?: string | null;
  discord_id?: string | null;
  ip?: string | null;
  user_agent?: string | null;
  browser_id?: string | null;
  path?: string | null;
  referrer?: string | null;
  extra?: unknown;
  created_at: string;
}
