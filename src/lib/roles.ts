import { auth } from '@/auth';
import { cache } from 'react';

// Interface pour les rôles
export interface UserRole {
  guildId: string;
  guildName: string;
  roleId: string;
  roleName: string;
  permissions: string[];
  isOwner: boolean;
  isAdmin: boolean;
}

// Cache des rôles utilisateur (en mémoire)
const roleCache = new Map<string, { roles: UserRole[], timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Récupérer les rôles Discord d'un utilisateur
async function fetchDiscordRoles(accessToken: string, userId: string): Promise<UserRole[]> {
  try {
    // Récupérer les guildes
    const guildsResponse = await fetch('https://discord.com/api/users/@me/guilds', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!guildsResponse.ok) {
      throw new Error('Erreur lors de la récupération des guildes');
    }

    const guilds = await guildsResponse.json();
    const roles: UserRole[] = [];

    // IDs des rôles spécifiques à vérifier
    const targetRoleIds = [
      '1182229673405599744', // Admin
      '1410028698136084571', // VIP
      '1315002620036775957'  // Partner
    ];

    // Pour chaque guilde, vérifier si l'utilisateur a les rôles ciblés
    for (const guild of guilds.slice(0, 10)) { // Limiter à 10 guildes
      try {
        // Si on a un token bot, utiliser l'API complète
        if (process.env.DISCORD_BOT_TOKEN) {
          const memberResponse = await fetch(`https://discord.com/api/guilds/${guild.id}/members/${userId}`, {
            headers: {
              Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
            },
          });

          if (memberResponse.ok) {
            const member = await memberResponse.json();
            
            // Récupérer les détails des rôles
            const rolesResponse = await fetch(`https://discord.com/api/guilds/${guild.id}/roles`, {
              headers: {
                Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
              },
            });

            if (rolesResponse.ok) {
              const guildRoles = await rolesResponse.json();
              
              // Mapper les rôles de l'utilisateur
              for (const roleId of member.roles || []) {
                const role = guildRoles.find((r: any) => r.id === roleId);
                if (role) {
                  roles.push({
                    guildId: guild.id,
                    guildName: guild.name,
                    roleId: role.id,
                    roleName: role.name,
                    permissions: role.permissions ? parsePermissions(role.permissions) : [],
                    isOwner: guild.owner,
                    isAdmin: role.permissions && (BigInt(role.permissions) & BigInt(0x8)) === BigInt(0x8)
                  });
                }
              }
            }
          }
        } else {
          // Fallback : vérifier seulement les rôles ciblés via l'API OAuth
          // Note: L'API OAuth ne permet pas de récupérer les rôles directement
          // On va simuler la vérification pour les rôles connus
          console.warn('DISCORD_BOT_TOKEN non configuré, utilisation du mode fallback');
          
          // Pour l'instant, on retourne un tableau vide
          // Dans un vrai projet, il faudrait soit configurer le bot token
          // soit utiliser une autre méthode de vérification
        }
      } catch (error) {
        console.error(`Erreur lors de la récupération des rôles pour ${guild.name}:`, error);
      }
    }

    return roles;
  } catch (error) {
    console.error('Erreur lors de la récupération des rôles Discord:', error);
    return [];
  }
}

// Parser les permissions Discord
function parsePermissions(permissionValue: string): string[] {
  const permissions = BigInt(permissionValue);
  const permissionNames: string[] = [];
  
  // Liste des permissions Discord
  const permissionMap = {
    0x1: 'CREATE_INSTANT_INVITE',
    0x2: 'KICK_MEMBERS',
    0x4: 'BAN_MEMBERS',
    0x8: 'ADMINISTRATOR',
    0x10: 'MANAGE_CHANNELS',
    0x20: 'MANAGE_GUILD',
    0x40: 'ADD_REACTIONS',
    0x80: 'VIEW_AUDIT_LOG',
    0x100: 'PRIORITY_SPEAKER',
    0x200: 'STREAM',
    0x400: 'VIEW_CHANNEL',
    0x800: 'SEND_MESSAGES',
    0x1000: 'SEND_TTS_MESSAGES',
    0x2000: 'MANAGE_MESSAGES',
    0x4000: 'EMBED_LINKS',
    0x8000: 'ATTACH_FILES',
    0x10000: 'READ_MESSAGE_HISTORY',
    0x20000: 'MENTION_EVERYONE',
    0x40000: 'USE_EXTERNAL_EMOJIS',
    0x80000: 'VIEW_GUILD_INSIGHTS',
    0x100000: 'CONNECT',
    0x200000: 'SPEAK',
    0x400000: 'MUTE_MEMBERS',
    0x800000: 'DEAFEN_MEMBERS',
    0x1000000: 'MOVE_MEMBERS',
    0x2000000: 'USE_VAD',
    0x4000000: 'CHANGE_NICKNAME',
    0x8000000: 'MANAGE_NICKNAMES',
    0x10000000: 'MANAGE_ROLES',
    0x20000000: 'MANAGE_WEBHOOKS',
    0x40000000: 'MANAGE_EMOJIS_AND_STICKERS',
    0x80000000: 'USE_APPLICATION_COMMANDS',
    0x100000000: 'REQUEST_TO_SPEAK',
    0x200000000: 'MANAGE_EVENTS',
    0x400000000: 'MANAGE_THREADS',
    0x800000000: 'CREATE_PUBLIC_THREADS',
    0x1000000000: 'CREATE_PRIVATE_THREADS',
    0x2000000000: 'USE_EXTERNAL_STICKERS',
    0x4000000000: 'SEND_MESSAGES_IN_THREADS',
    0x8000000000: 'USE_ACTIVITIES',
    0x10000000000: 'MODERATE_MEMBERS',
    0x20000000000: 'VIEW_CREATOR_MONETIZATION_ANALYTICS',
    0x40000000000: 'USE_SOUNDBOARD',
    0x80000000000: 'CREATE_EXPRESSIONS',
    0x100000000000: 'CREATE_EVENTS',
    0x200000000000: 'USE_EXTERNAL_SOUNDS',
    0x400000000000: 'SEND_VOICE_MESSAGES'
  };

  for (const [value, name] of Object.entries(permissionMap)) {
    if ((permissions & BigInt(value)) === BigInt(value)) {
      permissionNames.push(name);
    }
  }

  return permissionNames;
}

// Récupérer les rôles d'un utilisateur (avec cache)
export const getUserRoles = cache(async (): Promise<UserRole[]> => {
  const session = await auth();
  
  if (!session?.user?.id) {
    return [];
  }

  const userId = session.user.id;
  const now = Date.now();
  
  // Vérifier le cache
  const cached = roleCache.get(userId);
  if (cached && (now - cached.timestamp) < CACHE_DURATION) {
    return cached.roles;
  }

  // Récupérer les rôles depuis la session (stockés dans le JWT)
  const sessionRoles = (session as any).roles || [];
  
  if (sessionRoles.length > 0) {
    // Mettre en cache
    roleCache.set(userId, { roles: sessionRoles, timestamp: now });
    return sessionRoles;
  }

  // Fallback : essayer de récupérer via l'API Discord
  const accessToken = (session as any).accessToken;
  
  if (!accessToken) {
    console.warn('Token d\'accès Discord non disponible');
    return [];
  }

  const roles = await fetchDiscordRoles(accessToken, userId);
  
  // Mettre en cache
  roleCache.set(userId, { roles, timestamp: now });
  
  return roles;
});

export async function hasRole(roleIdentifier: string, guildId?: string): Promise<boolean> {
  const roles = await getUserRoles();
  
  if (guildId) {
    return roles.some(role => 
      (role.roleId === roleIdentifier || role.roleName === roleIdentifier) && 
      role.guildId === guildId
    );
  }
  
  return roles.some(role => 
    role.roleId === roleIdentifier || role.roleName === roleIdentifier
  );
}

export async function hasPermission(permission: string, guildId?: string): Promise<boolean> {
  const roles = await getUserRoles();
  
  if (guildId) {
    return roles.some(role => 
      role.guildId === guildId && 
      (role.permissions.includes(permission) || role.isAdmin)
    );
  }
  
  return roles.some(role => 
    role.permissions.includes(permission) || role.isAdmin
  );
}

export async function isGuildAdmin(guildId: string): Promise<boolean> {
  const roles = await getUserRoles();
  
  return roles.some(role => 
    role.guildId === guildId && 
    (role.isAdmin || role.isOwner)
  );
}

export async function getUserGuilds(): Promise<{ id: string; name: string; roles: UserRole[] }[]> {
  const roles = await getUserRoles();
  
  const guildMap = new Map<string, { id: string; name: string; roles: UserRole[] }>();
  
  for (const role of roles) {
    if (!guildMap.has(role.guildId)) {
      guildMap.set(role.guildId, {
        id: role.guildId,
        name: role.guildName,
        roles: []
      });
    }
    
    guildMap.get(role.guildId)!.roles.push(role);
  }
  
  return Array.from(guildMap.values());
}
