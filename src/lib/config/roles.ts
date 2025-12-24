export const DISCORD_ROLES = {
  ADMIN: process.env.DISCORD_ROLE_ADMIN || '1182229673405599744',
  PARTNER: process.env.DISCORD_ROLE_PARTNER || '1315002620036775957',
  SEMI_VIP: process.env.DISCORD_ROLE_SEMI_VIP || '1410028698136084571',
  VIP: process.env.DISCORD_ROLE_VIP || '1182229673405599744',
  
  GUILD_ID: process.env.DISCORD_GUILD_ID || '1182223934276513893',
} as const;

export function isAdminRole(roleId: string): boolean {
  return roleId === DISCORD_ROLES.ADMIN;
}

export function isPartnerRole(roleId: string): boolean {
  return roleId === DISCORD_ROLES.PARTNER;
}

export function isVipRole(roleId: string): boolean {
  return roleId === DISCORD_ROLES.VIP;
}

export function getPrivilegedRoles(): string[] {
  return [
    DISCORD_ROLES.ADMIN,
    DISCORD_ROLES.PARTNER,
    DISCORD_ROLES.VIP
  ];
}

export function isPrivilegedRole(roleId: string): boolean {
  return getPrivilegedRoles().includes(roleId);
}
