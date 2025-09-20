export interface DiscordEmbed {
  title: string;
  description: string;
  color: string;
  footer?: string;
  thumbnail?: string;
  image?: string;
  author?: {
    name?: string;
    icon_url?: string;
  };
  fields?: {
    name: string;
    value: string;
    inline?: boolean;
  }[];
}

export type EmbedField = NonNullable<DiscordEmbed['fields']>[0];

export interface MessageHistory {
  id: string;
  title: string;
  description: string;
  timestamp: Date;
  status: 'success' | 'error';
}

export interface PartnersClientProps {
  userRoles: {
    isAdmin: boolean;
    isVip: boolean;
    isPartner: boolean;
  };
}
