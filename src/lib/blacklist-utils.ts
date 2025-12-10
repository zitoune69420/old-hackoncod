import { addUserToBlacklist, removeUserFromBlacklist, getUserFromBlacklist, getUserSpecialStatus } from './database';

export interface BlacklistEntry {
  userId: string;
  reason?: string;
  addedAt?: Date;
}

/**
 * Ajouter un utilisateur à la blacklist
 */
export async function blacklistUser(userId: string, reason?: string, addedBy?: string): Promise<void> {
  try {
    await addUserToBlacklist(userId, reason, addedBy);
  } catch (error) {
    console.error("Error");
    throw error;
  }
}

/**
 * Retirer un utilisateur de la blacklist
 */
export async function unblacklistUser(userId: string): Promise<void> {
  try {
    await removeUserFromBlacklist(userId);
  } catch (error) {
    console.error("Error");
    throw error;
  }
}

/**
 * Vérifier si un utilisateur est blacklisté
 */
export async function isUserBlacklisted(userId: string): Promise<boolean> {
  try {
    return await getUserFromBlacklist(userId);
  } catch (error) {
    console.error("Error");
    return false;
  }
}

/**
 * Obtenir le statut complet d'un utilisateur spécial
 */
export async function getUserStatus(userId: string): Promise<any> {
  try {
    return await getUserSpecialStatus(userId);
  } catch (error) {
    console.error("Error");
    return null;
  }
}

/**
 * Script utilitaire pour gérer la blacklist via ligne de commande
 * Usage: npx tsx src/lib/blacklist-utils.ts add <userId> [reason]
 *        npx tsx src/lib/blacklist-utils.ts remove <userId>
 *        npx tsx src/lib/blacklist-utils.ts check <userId>
 */
if (require.main === module) {
  const args = process.argv.slice(2);
  const command = args[0];
  const userId = args[1];
  const reason = args[2];

  if (!command || !userId) {
    process.exit(1);
  }

  (async () => {
    try {
      switch (command) {
        case 'add':
          await blacklistUser(userId, reason);
          break;
        case 'remove':
          await unblacklistUser(userId);
          break;
        case 'check':
          const isBlacklisted = await isUserBlacklisted(userId);
          const userStatus = await getUserStatus(userId);
          if (userStatus) {
          }
          break;
        default:
          process.exit(1);
      }
    } catch (error) {
      console.error("Error");
      process.exit(1);
    }
  })();
}
