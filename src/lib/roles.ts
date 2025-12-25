import { auth } from '@/auth';
import { DISCORD_ROLES } from '@/lib/config/roles';

const TARGET_GUILD_ID = DISCORD_ROLES.GUILD_ID;

const roleCache = new Map<string, { roles: string[], timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000;
const pendingRequests = new Map<string, Promise<boolean>>();

export async function hasRole(roleId: string): Promise<boolean> {
  const session = await auth();
  
  if (!session?.user?.id || !process.env.DISCORD_BOT_TOKEN) {
    return false;
  }

  const userId = session.user.id;
  const cacheKey = userId;

  const cached = roleCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.roles.includes(roleId);
  }

  if (pendingRequests.has(cacheKey)) {
    const result = await pendingRequests.get(cacheKey)!;
    return result;
  }

  const fetchPromise = fetchUserRoles(userId, roleId);
  pendingRequests.set(cacheKey, fetchPromise);

  try {
    const result = await fetchPromise;
    return result;
  } finally {
    pendingRequests.delete(cacheKey);
  }
}

async function fetchUserRoles(userId: string, roleId: string): Promise<boolean> {
  try {
    if (!process.env.DISCORD_BOT_TOKEN) {
      return false;
    }

    const response = await fetch(`https://discord.com/api/v10/guilds/${TARGET_GUILD_ID}/members/${userId}`, {
      headers: {
        Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
      },
    });

    const member = await response.json();
    const roles = member.roles || [];

    roleCache.set(userId, {
      roles,
      timestamp: Date.now()
    });

    return roles.includes(roleId);
  } catch (error) {
    return false;
  }
}

export function clearRoleCache(): void {
  roleCache.clear();
  pendingRequests.clear();
}

/**
 * Vérifie si un utilisateur spécifique a un rôle Discord
 * @param userId - L'ID Discord de l'utilisateur
 * @param roleId - L'ID du rôle à vérifier
 * @returns true si l'utilisateur a le rôle, false sinon
 */
async function userHasRole(userId: string, roleId: string): Promise<boolean> {
  try {
    if (!process.env.DISCORD_BOT_TOKEN) {
      return false;
    }

    const response = await fetch(
      `https://discord.com/api/v10/guilds/${TARGET_GUILD_ID}/members/${userId}`,
      {
        headers: {
          Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
        },
      }
    );

    if (!response.ok) {
      return false;
    }

    const member = await response.json();
    const roles = member.roles || [];
    return roles.includes(roleId);
  } catch (error) {
    return false;
  }
}

/**
 * Ajoute un rôle Discord à un utilisateur
 * @param userId - L'ID Discord de l'utilisateur
 * @param roleId - L'ID du rôle à ajouter
 * @returns true si le rôle a été ajouté avec succès, false sinon
 */
export async function addDiscordRole(userId: string, roleId: string): Promise<boolean> {
  try {
    if (!process.env.DISCORD_BOT_TOKEN) {
      console.error('DISCORD_BOT_TOKEN is not configured');
      return false;
    }

    // Vérifier d'abord si l'utilisateur a déjà le rôle
    const hasRoleAlready = await userHasRole(userId, roleId);
    if (hasRoleAlready) {
      return true; // L'utilisateur a déjà le rôle
    }

    // Ajouter le rôle via l'API Discord
    const response = await fetch(
      `https://discord.com/api/v10/guilds/${TARGET_GUILD_ID}/members/${userId}/roles/${roleId}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Failed to add Discord role: ${response.status} - ${errorText}`);
      return false;
    }

    // Invalider le cache pour forcer une mise à jour
    roleCache.delete(userId);
    
    return true;
  } catch (error) {
    console.error('Error adding Discord role:', error);
    return false;
  }
}