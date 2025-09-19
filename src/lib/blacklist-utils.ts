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
    console.log(`✅ User ${userId} added to blacklist. Reason: ${reason || 'No reason provided'}`);
  } catch (error) {
    console.error(`❌ Error adding user ${userId} to blacklist:`, error);
    throw error;
  }
}

/**
 * Retirer un utilisateur de la blacklist
 */
export async function unblacklistUser(userId: string): Promise<void> {
  try {
    await removeUserFromBlacklist(userId);
    console.log(`✅ User ${userId} removed from blacklist`);
  } catch (error) {
    console.error(`❌ Error removing user ${userId} from blacklist:`, error);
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
    console.error(`❌ Error checking blacklist for user ${userId}:`, error);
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
    console.error(`❌ Error getting user status for ${userId}:`, error);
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
    console.log('Usage:');
    console.log('  npx tsx src/lib/blacklist-utils.ts add <userId> [reason]');
    console.log('  npx tsx src/lib/blacklist-utils.ts remove <userId>');
    console.log('  npx tsx src/lib/blacklist-utils.ts check <userId>');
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
          console.log(`User ${userId} is ${isBlacklisted ? 'BLACKLISTED' : 'NOT blacklisted'}`);
          if (userStatus) {
            console.log('Status details:', userStatus);
          }
          break;
        default:
          console.log('Invalid command. Use: add, remove, or check');
          process.exit(1);
      }
    } catch (error) {
      console.error('Script failed:', error);
      process.exit(1);
    }
  })();
}
