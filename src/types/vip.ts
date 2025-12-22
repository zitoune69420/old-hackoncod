export interface VipClientProps {
  userRoles: {
    isAdmin: boolean;
    isVip: boolean;
    isPartner: boolean;
  };
}

export type SortField = "id" | "name" | "mode" | "extension" | "game_id" | "crack" | "client";
export type SortOrder = "asc" | "desc";
