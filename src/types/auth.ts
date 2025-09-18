export interface User {
    id: number;
    email: string;
    password: string;
    name: string;
    created_at: Date;
    updated_at: Date;
    roles: string;
    token: string;
}

export interface DiscordUserData {
    id: string;
    username: string;
    discriminator: string;
    email: string;
    avatar: string;
    verified: boolean;
    locale: string;
    mfa_enabled: boolean;
    premium_type: number;
    
    global_name?: string;
    display_name?: string;
    public_flags?: number;
    flags?: number;
    banner?: string;
    accent_color?: number;
    avatar_decoration?: string;
    banner_color?: string;
    pronouns?: string;
    theme?: string;
    
    phone?: string;
    nsfw_allowed?: boolean;
    nsfw_content_filter?: number;
    premium_usage_flags?: number;
    purchased_flags?: number;
    premium_since?: string;
    premium_guild_since?: string;
    
    two_factor_enabled?: boolean;
    email_verified?: boolean;
    
    timezone?: string;
    
    guilds?: Array<{
      id: string;
      name: string;
      icon?: string;
      owner: boolean;
      permissions: string;
      features: string[];
    }>;
  }