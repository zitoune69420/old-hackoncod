export interface APIMember {
  id: number;
  name: string;
  added_by: string;
  added_at: string;
  discord_id?: string;
  discord_info?: {
    id: string;
    username: string;
    discriminator: string;
    nickname?: string;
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
    clan?: string | null;
    primary_guild?: string | null;
    raw?: {
      public_flags?: number;
      flags?: number;
      banner_color?: string;
      clan?: string | null;
      primary_guild?: string | null;
    };
  };
}

export interface MembersManagementClientProps {
  userRoles: {
    isAdmin: boolean;
    isVip: boolean;
    isPartner: boolean;
  };
}
