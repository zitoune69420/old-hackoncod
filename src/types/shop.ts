// Types pour le système Shop

export type ProductType = 'cheat' | 'service' | 'account';

export type OrderStatus = 'waiting_payment' | 'paid' | 'in_progress' | 'waiting_client' | 'completed' | 'cancelled';

export type MessageType = 'system' | 'client' | 'staff';

// Prix d'abonnement pour un cheat
export interface CheatPrice {
  id: string;
  cheat_id: string;
  label: string;
  duration_days: number | null; // NULL = lifetime
  price: number;
  currency: string;
  is_active: boolean;
  is_default: boolean;
  created_at: string;
}

// Prix personnalisé pour un service
export interface ServicePrice {
  id: string;
  service_id: string;
  label: string;
  price: number;
  currency: string;
  is_active: boolean;
  created_at: string;
}

// Produit Cheat
export interface ShopCheat {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  game: string | null;
  platform: string | null;
  status: string | null;
  image: string | null;
  requires_spoofer: boolean;
  requires_chat: boolean;
  is_active: boolean;
  revolut: string | null;
  paypal: string | null;
  created_by: string | null; // ID Discord du créateur
  created_at: string;
  updated_at: string;
  prices?: CheatPrice[]; // Prix associés (optionnel, chargé séparément)
}

// Produit Service
export interface ShopService {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  image: string | null;
  platform: string | null;
  game: string | null;
  is_active: boolean;
  delivery_type: string | null;
  estimated_delivery_minutes: number | null;
  requires_chat: boolean;
  revolut: string | null;
  paypal: string | null;
  created_by: string | null; // ID Discord du créateur
  created_at: string;
  updated_at: string;
  prices?: ServicePrice[]; // Prix associés (optionnel, chargé séparément)
}

// Produit Account
export interface ShopAccount {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  image: string | null;
  games: string | null;
  region: string | null;
  login: string | null;
  email: string | null;
  password: string | null;
  two_fa: boolean;
  level: number | null;
  is_ranked: boolean;
  last_activity: string | null;
  price: number;
  currency: string | null;
  requires_chat: boolean;
  revolut: string | null;
  paypal: string | null;
  created_by: string | null; // ID Discord du créateur
  created_at: string;
  updated_at: string;
}

// Review
export interface ShopReview {
  id: string;
  product_type: string;
  product_id: string;
  user_id: string | null; // Discord ID ou null
  rating: number;
  comment: string | null;
  is_visible: boolean;
  image: string | null;
  created_at: string;
}

// Type union pour les produits
export type Product = ShopCheat | ShopService | ShopAccount;

export interface PreOrderFormData {
  // Pour les cheats
  game_id?: string;
  platform?: string;
  // Pour les services
  service_type?: string;
  details?: string;
  // Pour les comptes
  account_type?: string;
  // Champs communs
  notes?: string;
  [key: string]: any; // Pour permettre des champs dynamiques selon le type
}

export interface Order {
  id: string;
  user_id: string;
  product_id: string;
  product_type: ProductType;
  status: OrderStatus;
  price: number;
  pre_order_data: PreOrderFormData | null;
  payment_intent_id: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  product?: Product;
  ticket_number?: number;
  archived?: boolean;
  language?: string | null;
}

export interface TicketMessage {
  id: string;
  order_id: string;
  type: MessageType;
  content: string;
  sent_by: string | null; // user_id pour client/staff, null pour system
  created_at: string;
  user?: {
    id: string;
    name: string | null;
    image: string | null;
  };
}

export interface Ticket {
  order: Order;
  last_message: TicketMessage | null;
  unread_count?: number;
}

