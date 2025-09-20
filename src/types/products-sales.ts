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
  id: number;
  ventes_id: number;
  email: string;
  login: string;
  old_mdp: string;
  new_mdp: string;
  secret: string;
  last_activity: string;
  balance: string;
  register_date: string;
  level: number;
  country: string;
  origin: string;
  two_fa: boolean;
  friends: number;
  total_games: number;
  total_skins: number;
  region: string;
}

export interface VenteCheat {
  id: number;
  ventes_id: number;
  cheat_key: string;
  link: string;
  help: string;
  review: boolean;
}

export interface Vente {
  id: number;
  title: string;
  price: string;
  price_without_benefit?: string | null;
  selled_by: string;
  date: string;
  buy_by: string | null;
  notes: string | null;
  type: 'compte' | 'cheat';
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
