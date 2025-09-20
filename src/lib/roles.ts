import { auth } from '@/auth';

const TARGET_GUILD_ID = '1182223934276513893';

// Cache pour éviter les appels répétés
const roleCache = new Map<string, { roles: string[], timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
const pendingRequests = new Map<string, Promise<boolean>>();

export async function hasRole(roleId: string): Promise<boolean> {
  const session = await auth();
  
  if (!session?.user?.id || !process.env.DISCORD_BOT_TOKEN) {
    return false;
  }

  const userId = session.user.id;
  const cacheKey = userId;

  // Vérifier le cache d'abord
  const cached = roleCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.roles.includes(roleId);
  }

  // Éviter les appels multiples simultanés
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
    const response = await fetch(`https://discord.com/api/v10/guilds/${TARGET_GUILD_ID}/members/${userId}`, {
      headers: {
        Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
      },
    });

    if (!response.ok) {
      console.error(`Erreur API Discord: ${response.status} ${response.statusText}`);
      return false;
    }

    const member = await response.json();
    const roles = member.roles || [];

    // Mettre en cache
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

// Fonction pour vider le cache (utile pour les tests ou en cas de problème)
export function clearRoleCache(): void {
  roleCache.clear();
  pendingRequests.clear();
}