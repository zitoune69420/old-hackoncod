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
      console.error('❌ DISCORD_BOT_TOKEN non défini dans les variables d\'environnement');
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
    console.error('Erreur lors de la récupération des rôles:', error);
    return false;
  }
}

export function clearRoleCache(): void {
  roleCache.clear();
  pendingRequests.clear();
}