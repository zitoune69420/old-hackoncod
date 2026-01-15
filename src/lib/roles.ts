import { auth } from '@/auth';
import { DISCORD_ROLES } from '@/lib/config/roles';

const TARGET_GUILD_ID = DISCORD_ROLES.GUILD_ID;

// ===== POINT 5: Liste en mémoire des utilisateurs bannis (invalidation immédiate) =====
// Set pour stocker les IDs des utilisateurs bannis (accès O(1))
const bannedUsersSet = new Set<string>();

/**
 * Ajouter un utilisateur à la liste des bannis en mémoire
 * Appelé immédiatement lors d'un ban pour invalidation instantanée
 */
export function addBannedUserToMemory(userId: string): void {
  bannedUsersSet.add(userId);
}

/**
 * Retirer un utilisateur de la liste des bannis en mémoire
 * Appelé lors d'un unban
 */
export function removeBannedUserFromMemory(userId: string): void {
  bannedUsersSet.delete(userId);
}

/**
 * Vérifier si un utilisateur est dans la liste des bannis en mémoire
 * Vérification ultra-rapide (O(1))
 */
export function isUserBannedInMemory(userId: string): boolean {
  return bannedUsersSet.has(userId);
}

// ===== POINT 2: Cache avec TTL court pour les vérifications Discord =====
interface BanCacheEntry {
  isBanned: boolean;
  timestamp: number;
}

const banCache = new Map<string, BanCacheEntry>();
const BAN_CACHE_TTL = 45 * 1000; // 45 secondes (entre 30-60s comme recommandé)

/**
 * Nettoyer le cache des bans expirés
 * Appelé automatiquement lors des vérifications pour éviter setInterval dans Edge/Serverless
 */
function cleanBanCacheIfNeeded(): void {
  // Nettoyer seulement si le cache devient trop grand (> 1000 entrées)
  if (banCache.size > 1000) {
    const now = Date.now();
    for (const [userId, entry] of banCache.entries()) {
      if (now - entry.timestamp > BAN_CACHE_TTL) {
        banCache.delete(userId);
      }
    }
  }
}

// ===== POINT 6: Rate limiting pour les vérifications Discord =====
interface RateLimitEntry {
  lastCheck: number;
  count: number;
}

const rateLimitMap = new Map<string, RateLimitEntry>();
const RATE_LIMIT_WINDOW = 30 * 1000; // 30 secondes
const MAX_CHECKS_PER_WINDOW = 1; // 1 vérification par fenêtre de 30s

/**
 * Vérifier si on peut faire une vérification Discord (rate limiting)
 */
function canCheckDiscordBan(userId: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(userId);

  if (!entry) {
    rateLimitMap.set(userId, { lastCheck: now, count: 1 });
    return true;
  }

  // Si la fenêtre est expirée, réinitialiser
  if (now - entry.lastCheck > RATE_LIMIT_WINDOW) {
    rateLimitMap.set(userId, { lastCheck: now, count: 1 });
    return true;
  }

  // Si on a déjà fait le maximum de vérifications dans la fenêtre
  if (entry.count >= MAX_CHECKS_PER_WINDOW) {
    return false;
  }

  // Incrémenter le compteur
  entry.count++;
  return true;
}

/**
 * Vérifier si un utilisateur est banni sur Discord
 * Cette fonction utilise :
 * - Liste en mémoire pour vérification instantanée
 * - Cache avec TTL court pour éviter trop d'appels API
 * - Rate limiting pour protéger l'API Discord
 */
export async function isUserBannedOnDiscord(userId: string): Promise<boolean> {
  // ===== POINT 5: Vérification rapide en mémoire d'abord =====
  if (isUserBannedInMemory(userId)) {
    return true;
  }

  // Nettoyer le cache si nécessaire (évite la croissance infinie)
  cleanBanCacheIfNeeded();
  
  // ===== POINT 2: Vérifier le cache =====
  const cached = banCache.get(userId);
  if (cached) {
    const now = Date.now();
    if (now - cached.timestamp < BAN_CACHE_TTL) {
      // Si banni dans le cache, ajouter à la liste mémoire aussi
      if (cached.isBanned) {
        addBannedUserToMemory(userId);
      }
      return cached.isBanned;
    }
  }

  // ===== POINT 6: Rate limiting =====
  if (!canCheckDiscordBan(userId)) {
    // Si rate limit atteint, utiliser le cache même s'il est expiré
    if (cached) {
      return cached.isBanned;
    }
    // Sinon, retourner false pour ne pas bloquer (mieux vaut laisser passer que bloquer par erreur)
    return false;
  }

  // Faire l'appel API Discord
  const guildId = DISCORD_ROLES.GUILD_ID;
  const botToken = process.env.DISCORD_BOT_TOKEN;

  if (!guildId || !botToken) {
    return false;
  }

  try {
    const url = `https://discord.com/api/v10/guilds/${guildId}/bans/${userId}`;
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bot ${botToken.trim()}`,
      },
    });

    let isBanned = false;

    if (res.status === 404) {
      // 404 = pas banni
      isBanned = false;
    } else if (res.ok) {
      // 200 = banni
      isBanned = true;
      // Ajouter immédiatement à la liste mémoire
      addBannedUserToMemory(userId);
    } else {
      // Erreur (401, 403, etc.) - utiliser le cache si disponible
      if (cached) {
        return cached.isBanned;
      }
      return false;
    }

    // ===== POINT 2: Mettre en cache le résultat =====
    banCache.set(userId, {
      isBanned,
      timestamp: Date.now(),
    });

    return isBanned;
  } catch (error) {
    // En cas d'erreur, utiliser le cache si disponible
    if (cached) {
      return cached.isBanned;
    }
    // Sinon, retourner false pour ne pas bloquer l'accès
    return false;
  }
}

const roleCache = new Map<string, { roles: string[], timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000;
const pendingRequests = new Map<string, Promise<string[]>>();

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

  // Si une requête est en cours, attendre qu'elle se termine et utiliser les rôles récupérés
  if (pendingRequests.has(cacheKey)) {
    const roles = await pendingRequests.get(cacheKey)!;
    return roles.includes(roleId);
  }

  // Créer une Promise qui récupère tous les rôles (pas juste vérifier un rôle)
  const fetchPromise = fetchAllUserRoles(userId);
  pendingRequests.set(cacheKey, fetchPromise);

  try {
    const roles = await fetchPromise;
    return roles.includes(roleId);
  } finally {
    pendingRequests.delete(cacheKey);
  }
}

// Fonction pour récupérer tous les rôles d'un utilisateur (une seule fois)
async function fetchAllUserRoles(userId: string): Promise<string[]> {
  try {
    if (!process.env.DISCORD_BOT_TOKEN) {
      return [];
    }

    const url = `https://discord.com/api/v10/guilds/${TARGET_GUILD_ID}/members/${userId}`;
    
    const response = await fetch(url, {
      headers: {
        Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText };
      }
      
      console.error(`Failed to fetch Discord member roles: ${response.status}`, {
        status: response.status,
        statusText: response.statusText,
        error: errorData,
        userId,
        guildId: TARGET_GUILD_ID,
      });
      
      // Si l'utilisateur n'est pas membre du serveur (404), retourner un tableau vide
      if (response.status === 404) {
        // do nothing
      }
      
      return [];
    }

    const member = await response.json();
    const roles = member.roles || [];

    // Mettre en cache tous les rôles
    roleCache.set(userId, {
      roles,
      timestamp: Date.now()
    });

    return roles;
  } catch (error) {
    console.error('Error fetching user roles:', error);
    return [];
  }
}

export function clearRoleCache(): void {
  roleCache.clear();
  pendingRequests.clear();
}

/**
 * Vide le cache pour un utilisateur spécifique
 */
export function clearUserRoleCache(userId: string): void {
  roleCache.delete(userId);
  pendingRequests.delete(userId);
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