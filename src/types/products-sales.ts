export interface DiscordUser {
  id: string;
  username: string;
  global_name: string;
  avatar?: {
    link: string;
  };
  discriminator: string;
  created_at: string;
  accent_color?: number;
  banner?: {
    color?: string;
  };
  badges?: string[];
  raw?: {
    public_flags?: number;
    clan?: unknown;
    primary_guild?: unknown;
  };
}

export interface VenteCompte {
  id: string; // UUID
  sale_id: string; // UUID référence vers sale (anciennement ventes_id)
  email: string | null;
  login: string | null;
  old_password: string | null; // anciennement old_mdp
  new_password: string | null; // anciennement new_mdp
  last_activity: string | null;
  balance: number | null;
  register: string | null; // anciennement register_date
  level: number | null;
  country: string | null;
  origin: string | null;
  zla: boolean | null; // anciennement two_fa
  friends: number | null;
  games: number | null; // anciennement total_games
  skins: number | null; // anciennement total_skins
  region: string | null;
  created_at: string;
  updated_at: string;
}

export interface VenteCheat {
  id: string; // UUID
  sale_id: string; // UUID référence vers sale (anciennement ventes_id)
  key: string | null; // anciennement cheat_key
  link: string | null;
  notes: string | null; // anciennement help
  created_at: string;
  updated_at: string;
}

export interface Vente {
  id: string; // UUID
  title: string;
  price: number;
  og_price: number | null; // anciennement price_without_benefit
  selled_by: string | null; // UUID référence vers users
  buy_by: string | null; // UUID référence vers users
  date: string | null;
  type: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  compte?: VenteCompte;
  cheat?: VenteCheat;
  sellerInfo?: DiscordUser;
  buyerInfo?: DiscordUser;
}

export interface NewVenteForm {
  title: string;
  price: string;
  price_without_benefit: string;
  type: 'compte' | 'cheat';
  notes: string;
  selled_by: string;
  buy_by: string;
  email: string;
  login: string;
  old_mdp: string;
  new_mdp: string;
  secret: string;
  balance: string;
  level: string;
  country: string;
  region: string;
  origin: string;
  last_activity: string;
  register_date: string;
  two_fa: boolean;
  friends: string;
  total_games: string;
  total_skins: string;
  cheat_key: string;
  link: string;
  help: string;
  review: boolean;
}

export interface AvailableUser {
  name: string;
  id: string;
  discord_info?: DiscordUser;
}

export interface StatsKpis {
  total: number;
  avg: number;
  today: number;
  best: { label: string; count: number };
  totalPrice: number;
  totalBenefit: number;
}

export interface DayData {
  key: string;
  label: string;
  count: number;
}

export interface ProductsSalesClientProps {
  userRoles: {
    isAdmin: boolean;
    isVip: boolean;
    isPartner: boolean;
  };
}
