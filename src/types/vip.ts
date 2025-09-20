export interface VipClientProps {
  userRoles: {
    isAdmin: boolean;
    isVip: boolean;
    isPartner: boolean;
  };
}

export type SortField = "id" | "name" | "mode" | "extension" | "call_of_duty" | "crack" | "client";
export type SortOrder = "asc" | "desc";
