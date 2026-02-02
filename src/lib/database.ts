import { Cheat } from '@/types/cheat';
import { Game } from '@/types/game';
import { Video } from '@/types/video';
import { Review } from '@/types/review';
import { FileRecord } from '@/types/file';
import { SecurityLog } from '@/types/security-log';
import { SpecialUser } from '@/types/special-user';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from './supabase';

// Note: Ce fichier utilise maintenant Supabase (PostgreSQL) au lieu de MySQL
// Toutes les fonctions ont été migrées pour utiliser les nouveaux noms de tables

// Fonction pour trouver un utilisateur par email
export async function findUserByEmail(email: string) {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();
    
    if (error || !data) return null;
    return data;
  } catch (error) {
    return null;
  }
}

// Fonction pour créer un utilisateur
export async function createUser(email: string, password: string, name: string) {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('users')
      .insert({ email, password, name })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    throw error;
  }
}

// Fonction pour récupérer le dernier cheat ajouté
export async function getLastCheatAdded(): Promise<Cheat | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('cheat')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (error || !data) return null;
    return data as Cheat;
  } catch (error) {
    return null;
  }
}

// Fonction pour récupérer le dernier game ajouté
export async function getLastGameAdded(): Promise<Game | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('game')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (error || !data) return null;
    return data as Game;
  } catch (error) {
    return null;
  }
}

// Fonction pour récupérer le dernier video ajouté
export async function getLastVideoAdded(): Promise<Video | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('video')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (error || !data) return null;
    return data as Video;
  } catch (error) {
    return null;
  }
}

// Fonction pour récupérer le nombre de cheats
export async function getCountCheats(): Promise<number> {
  try {
    const supabase = getSupabaseClient();
    const { count, error } = await supabase
      .from('cheat')
      .select('*', { count: 'exact', head: true });
    
    if (error) return 0;
    return count || 0;
  } catch (error) {
    return 0;
  }
}

// Fonction pour récupérer le nombre de games
export async function getCountGames(): Promise<number> {
  try {
    const supabase = getSupabaseClient();
    const { count, error } = await supabase
      .from('game')
      .select('*', { count: 'exact', head: true });
    
    if (error) return 0;
    return count || 0;
  } catch (error) {
    return 0;
  }
}

// Fonction pour récupérer le nombre de videos
export async function getCountVideos(): Promise<number> {
  try {
    const supabase = getSupabaseClient();
    const { count, error } = await supabase
      .from('video')
      .select('*', { count: 'exact', head: true });
    
    if (error) return 0;
    return count || 0;
  } catch (error) {
    return 0;
  }
}

// Fonction pour récupérer le nombre de reviews
export async function getCountReviews(): Promise<number> {
  try {
    const supabase = getSupabaseClient();
    const { count, error } = await supabase
      .from('review')
      .select('*', { count: 'exact', head: true });
    
    if (error) return 0;
    return count || 0;
  } catch (error) {
    return 0;
  }
}

// Fonction pour récupérer les cheats en fonction du jeu
export async function getCheatsByGame(gameId: string): Promise<Cheat[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('cheat')
      .select('*')
      .eq('game_id', gameId);
    
    if (error) return [];
    return (data || []) as Cheat[];
  } catch (error) {
    return [];
  }
}

// Fonction pour récupérer les games
export async function getGames(): Promise<Game[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('game')
      .select('*');
    
    if (error) return [];
    return (data || []) as Game[];
  } catch (error) {
    return [];
  }
}

// Fonction pour récupérer les vidéos
export async function getVideos(): Promise<Video[]> {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('video')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return [];
    }

    return (data || []) as Video[];
  } catch (error) {
    return [];
  }
}

// Fonction pour récupérer les avis
export async function getReviews(): Promise<any[]> {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('review')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return [];
    }

    return data || [];
  } catch (error) {
    return [];
  }
}

// Fonction pour récupérer les avis avec pagination (load more)
export async function getReviewsPaginated(limit: number, offset: number): Promise<{ data: any[]; hasMore: boolean }> {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('review')
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      return { data: [], hasMore: false };
    }

    const list = data || [];
    const hasMore = list.length === limit;
    return { data: list, hasMore };
  } catch (error) {
    return { data: [], hasMore: false };
  }
}

// Fonction pour ajouter un avis
export async function addReview(review: { user_id: string | null; message: string; note: number }): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('review')
      .insert({
        user_id: review.user_id,
        message: review.message,
        note: review.note
      });
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// Fonction pour récupérer les discussions du forum
export async function getDiscussions(): Promise<any[]> {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('thread')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return [];
    }

    return data || [];
  } catch (error) {
    return [];
  }
}

// ===== FONCTIONS D'ADMINISTRATION DES CHEATS =====

// Fonction pour récupérer tous les cheats (admin)
export async function getAllCheats(): Promise<Cheat[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('cheat')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) return [];
    return (data || []) as Cheat[];
  } catch (error) {
    return [];
  }
}

// Fonction pour ajouter un cheat (admin)
export async function addCheat(cheat: Omit<Cheat, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('cheat')
      .insert({
        name: cheat.name,
        game_id: cheat.game_id || null,
        mode: cheat.mode || null,
        platform: cheat.platform || null,
        crack: cheat.crack || false,
        client: cheat.client || null,
        extension: cheat.extension || null,
        link: cheat.link || null,
        statut: cheat.statut || 'Undetected',
        vip: cheat.vip || false,
        semi_vip: cheat.semi_vip || false
      });
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// Fonction pour mettre à jour un cheat (admin)
export async function updateCheat(id: string, cheat: Omit<Cheat, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('cheat')
      .update({
        name: cheat.name,
        game_id: cheat.game_id || null,
        mode: cheat.mode || null,
        platform: cheat.platform || null,
        crack: cheat.crack || false,
        client: cheat.client || null,
        extension: cheat.extension || null,
        link: cheat.link || null,
        statut: cheat.statut || 'Undetected',
        vip: cheat.vip || false,
        semi_vip: cheat.semi_vip || false,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// Fonction pour supprimer un cheat (admin)
export async function deleteCheat(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('cheat')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// Fonction pour récupérer un utilisateur de la blacklist
export async function getUserFromBlacklist(userId: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('retard')
      .select('*')
      .eq('discord', userId)
      .single();
    
    if (error || !data) return false;
    return true;
  } catch (error) {
    return false;
  }
}

// Fonction pour ajouter un utilisateur à la blacklist
export async function addUserToBlacklist(
  userId: string, 
  reason?: string, 
  addedBy?: string,
  fingerprint?: string,
  ip?: string
): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('retard')
      .insert({
        discord: userId,
        reason: reason || 'No reason provided',
        added_by: addedBy || null
      });
    
    if (error) throw error;
    
    // Ajouter immédiatement à la liste mémoire pour invalidation instantanée
    try {
      const { addBannedUserToMemory } = await import('@/lib/roles');
      addBannedUserToMemory(userId);
    } catch (importError) {
      // Ignorer les erreurs d'import (peut arriver dans certains contextes)
    }
    
    // Ajouter aussi le fingerprint et l'IP si fournis
    if (fingerprint) {
      try {
        await addFingerprintToBlacklist(fingerprint, userId, reason);
      } catch (error) {
        // Logger l'erreur pour diagnostiquer
        console.error('Failed to add fingerprint to blacklist:', error);
        // Si l'erreur est "table doesn't exist", c'est normal (tables pas encore créées)
        if (error instanceof Error && error.message.includes('does not exist')) {
          console.warn('Table banned_fingerprints does not exist. Please run create_banned_tables.sql');
        }
      }
    }
    
    if (ip && ip !== 'unknown') {
      try {
        await addIPToBlacklist(ip, userId, reason);
      } catch (error) {
        // Logger l'erreur pour diagnostiquer
        console.error('Failed to add IP to blacklist:', error);
        // Si l'erreur est "table doesn't exist", c'est normal (tables pas encore créées)
        if (error instanceof Error && error.message.includes('does not exist')) {
          console.warn('Table banned_ips does not exist. Please run create_banned_tables.sql');
        }
      }
    }
  } catch (error) {
    throw error;
  }
}

// Fonction pour retirer un utilisateur de la blacklist
export async function removeUserFromBlacklist(userId: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('retard')
      .delete()
      .eq('discord', userId);
    
    if (error) throw error;
    
    // Retirer aussi les fingerprints et IPs associés
    try {
      await removeFingerprintsFromBlacklist(userId);
    } catch (error) {
      console.error('⚠️ Failed to remove fingerprints from blacklist:', error);
      // Ne pas bloquer le processus si ça échoue
    }
    
    try {
      await removeIPsFromBlacklist(userId);
    } catch (error) {
      console.error('⚠️ Failed to remove IPs from blacklist:', error);
      // Ne pas bloquer le processus si ça échoue
    }
    
    // Retirer immédiatement de la liste mémoire
    try {
      const { removeBannedUserFromMemory } = await import('@/lib/roles');
      removeBannedUserFromMemory(userId);
    } catch (importError) {
      // Ignorer les erreurs d'import (peut arriver dans certains contextes)
    }
  } catch (error) {
    throw error;
  }
}

// Fonction pour obtenir les détails d'un utilisateur spécial
export async function getUserSpecialStatus(userId: string): Promise<{ status: string; reason: string | null; addedBy: string | null; createdAt: string } | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('retard')
      .select('reason, added_by, created_at')
      .eq('discord', userId)
      .single();
    
    if (error || !data) return null;
    return {
      status: 'black',
      reason: data.reason || null,
      addedBy: data.added_by || null,
      createdAt: data.created_at
    };
  } catch (error) {
    return null;
  }
}

// ===== FONCTIONS D'ADMINISTRATION DES GAMES =====

// Fonction pour récupérer tous les games (admin)
export async function getAllGames(): Promise<Game[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('game')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) return [];
    return (data || []) as Game[];
  } catch (error) {
    return [];
  }
}

// Fonction pour ajouter un game (admin)
export async function addGame(game: Omit<Game, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('game')
      .insert({
        title: game.title,
        description: game.description,
        image: game.image,
        steam: game.steam || null,
        link: game.link || null,
        client: game.client || null,
        displayed: game.displayed ?? true
      });
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// Fonction pour mettre à jour un game (admin)
export async function updateGame(id: string, game: Omit<Game, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('game')
      .update({
        title: game.title,
        description: game.description,
        image: game.image,
        steam: game.steam || null,
        link: game.link || null,
        client: game.client || null,
        displayed: game.displayed ?? true,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// Fonction pour supprimer un game (admin)
export async function deleteGame(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('game')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// ===== FONCTIONS D'ADMINISTRATION DES VIDEOS =====

// Fonction pour ajouter un video (admin)
export async function addVideo(video: Omit<Video, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('video')
      .insert({
        title: video.title,
        description: video.description || null,
        link: video.link,
        image: video.image || null
      });
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// Fonction pour mettre à jour un video (admin)
export async function updateVideo(id: string, video: Omit<Video, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('video')
      .update({
        title: video.title,
        description: video.description || null,
        link: video.link,
        image: video.image || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// Fonction pour supprimer un video (admin)
export async function deleteVideo(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('video')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// ===== FONCTIONS D'ADMINISTRATION DES REVIEWS =====

// Fonction pour récupérer tous les reviews (admin)
export async function getAllReviews(): Promise<Review[]> {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('review')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return [];
    }

    return (data || []) as Review[];
  } catch (error) {
    return [];
  }
}

// Fonction pour mettre à jour un review (admin)
export async function updateReview(id: string, review: Omit<Review, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('review')
      .update({
        user_id: review.user_id || null,
        message: review.message,
        note: review.note,
        image: review.image || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// Fonction pour supprimer un review (admin)
export async function deleteReview(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('review')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// ===== FONCTIONS D'ADMINISTRATION DES FILES (SUPABASE) =====

// Mapping simple extension -> type MIME
const FILE_MIME_TYPES: { [key: string]: string } = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  pdf: 'application/pdf',
  txt: 'text/plain',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  zip: 'application/zip',
  rar: 'application/x-rar-compressed',
};

function inferMimeTypeFromName(name: string): string {
  const extension = name.split('.').pop()?.toLowerCase() || '';
  return FILE_MIME_TYPES[extension] || 'application/octet-stream';
}

// Fonction pour récupérer tous les files (admin) - depuis Supabase Storage
export async function getAllFiles(): Promise<FileRecord[]> {
  try {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .list('', {
        limit: 1000,
        sortBy: { column: 'created_at', order: 'desc' },
      });

    if (error) {
      return [];
    }

    const files = (data || [])
      // On ignore les dossiers potentiels
      .filter((item) => !item.name.endsWith('/'))
      .map<FileRecord>((item) => {
        const originalName = item.name.replace(/^\d+-/, '');
        const type = inferMimeTypeFromName(originalName);

        return {
          id: item.name, // Utiliser le nom dans le bucket comme ID
          name: originalName,
          size: typeof item.metadata?.size === 'number' ? item.metadata.size : 0,
          type,
          // On stocke le chemin interne dans le bucket ; l'API exposera une vraie URL publique
          path: item.name,
          createdAt: item.created_at || new Date().toISOString(),
        };
      });

    return files;
  } catch (error) {
    return [];
  }
}

// Fonction pour supprimer un file (admin) - depuis Supabase Storage
export async function deleteFile(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .remove([id]);

    if (error) {
      throw error;
    }
  } catch (error) {
    throw error;
  }
}

// Fonction pour récupérer un file par ID (admin) - depuis Supabase Storage
export async function getFileById(id: string): Promise<FileRecord | null> {
  try {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .list('', { search: id, limit: 1000 });

    if (error) {
      return null;
    }

    const item = (data || []).find((file) => file.name === id);
    if (!item) {
      return null;
    }

    const originalName = id.replace(/^\d+-/, '');
    const type = inferMimeTypeFromName(originalName);

    return {
      id,
      name: originalName,
      size: typeof item.metadata?.size === 'number' ? item.metadata.size : 0,
      type,
      path: id,
      createdAt: item.created_at || new Date().toISOString(),
    };
  } catch (error) {
    return null;
  }
}

// ===== FONCTIONS D'ADMINISTRATION DES LOGS =====

// Fonction pour récupérer les logs de sécurité (admin)
// Note: La table security_logs n'existe pas dans la nouvelle structure
// Cette fonction est conservée pour compatibilité mais retournera un tableau vide
export async function getSecurityLogs(page: number = 1, pageSize: number = 20, filters?: {
  discord_id?: string;
  action_type?: string;
}): Promise<{ logs: SecurityLog[]; total: number }> {
  // TODO: Implémenter si nécessaire avec la nouvelle structure
  return { logs: [], total: 0 };
}

// Fonction pour ajouter un log de sécurité
// Note: La table security_logs n'existe pas dans la nouvelle structure
export async function addSecurityLog(log: Omit<SecurityLog, 'id' | 'created_at'>): Promise<void> {
  // TODO: Implémenter si nécessaire avec la nouvelle structure
}

// ===== FONCTIONS DE TRACKING DES FINGERPRINTS ET IPs DES UTILISATEURS =====

/**
 * Sauvegarder le fingerprint d'un utilisateur (pour récupération lors du ban)
 */
export async function saveUserFingerprint(discordId: string, fingerprint: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('user_fingerprints')
      .insert({
        discord_id: discordId,
        fingerprint,
        created_at: new Date().toISOString()
      });
    
    if (error) {
      // Si la table n'existe pas, ignorer silencieusement
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        return;
      }
      // Si duplicate, ignorer (normal, plusieurs requêtes avec le même fingerprint)
      if (error.code === '23505') {
        return;
      }
      console.error('Error saving user fingerprint:', error);
    }
  } catch (error) {
    // Ignorer les erreurs silencieusement
  }
}

/**
 * Sauvegarder l'IP d'un utilisateur (pour récupération lors du ban)
 */
export async function saveUserIP(discordId: string, ip: string): Promise<void> {
  try {
    if (ip === 'unknown') return;
    
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('user_ips')
      .insert({
        discord_id: discordId,
        ip,
        created_at: new Date().toISOString()
      });
    
    if (error) {
      // Si la table n'existe pas, ignorer silencieusement
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        return;
      }
      // Si duplicate, ignorer (normal, plusieurs requêtes avec la même IP)
      if (error.code === '23505') {
        return;
      }
      console.error('Error saving user IP:', error);
    }
  } catch (error) {
    // Ignorer les erreurs silencieusement
  }
}

/**
 * Récupérer les derniers fingerprints d'un utilisateur
 */
export async function getUserFingerprints(discordId: string, limit: number = 5): Promise<string[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('user_fingerprints')
      .select('fingerprint')
      .eq('discord_id', discordId)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) {
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        return [];
      }
      return [];
    }
    
    return (data || []).map((item: any) => item.fingerprint);
  } catch (error) {
    return [];
  }
}

/**
 * Récupérer les dernières IPs d'un utilisateur
 */
export async function getUserIPs(discordId: string, limit: number = 5): Promise<string[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('user_ips')
      .select('ip')
      .eq('discord_id', discordId)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) {
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        return [];
      }
      return [];
    }
    
    return (data || []).map((item: any) => item.ip).filter((ip: string) => ip !== 'unknown');
  } catch (error) {
    return [];
  }
}

// ===== FONCTIONS DE GESTION DES FINGERPRINTS ET IPs BANNIS =====

/**
 * Vérifier si un fingerprint est banni
 */
export async function isFingerprintBanned(fingerprint: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient();
    console.log('🔍 [DB] Querying banned_fingerprints for:', fingerprint.substring(0, 8) + '...');
    const { data, error } = await supabase
      .from('banned_fingerprints')
      .select('fingerprint')
      .eq('fingerprint', fingerprint)
      .limit(1);
    
    if (error) {
      // Si la table n'existe pas, retourner false (ne pas bloquer)
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        console.warn('⚠️ Table banned_fingerprints does not exist! Please run create_banned_tables.sql');
        return false;
      }
      console.error('❌ Error checking fingerprint ban:', error);
      return false;
    }
    
    console.log('🔍 [DB] Query result:', {
      fingerprint: fingerprint.substring(0, 8) + '...',
      dataLength: data?.length || 0,
      data: data
    });
    
    const isBanned = !!(data && data.length > 0);
    if (isBanned) {
      console.log('✅ Fingerprint found in ban list:', fingerprint.substring(0, 8) + '...');
    } else {
      console.log('❌ Fingerprint NOT found in ban list:', fingerprint.substring(0, 8) + '...');
    }
    return isBanned;
  } catch (error) {
    console.error('❌ Exception checking fingerprint ban:', error);
    return false;
  }
}

/**
 * Vérifier si une IP est bannie
 */
export async function isIPBanned(ip: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient();
    console.log('🔍 [DB] Querying banned_ips for:', ip);
    const { data, error } = await supabase
      .from('banned_ips')
      .select('ip')
      .eq('ip', ip)
      .limit(1);
    
    if (error) {
      // Si la table n'existe pas, retourner false (ne pas bloquer)
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        console.warn('⚠️ Table banned_ips does not exist! Please run create_banned_tables.sql');
        return false;
      }
      console.error('❌ Error checking IP ban:', error);
      return false;
    }
    
    console.log('🔍 [DB] Query result:', {
      ip,
      dataLength: data?.length || 0,
      data: data
    });
    
    const isBanned = !!(data && data.length > 0);
    if (isBanned) {
      console.log('✅ IP found in ban list:', ip);
    } else {
      console.log('❌ IP NOT found in ban list:', ip);
    }
    return isBanned;
  } catch (error) {
    console.error('❌ Exception checking IP ban:', error);
    return false;
  }
}

/**
 * Ajouter un fingerprint à la blacklist
 */
export async function addFingerprintToBlacklist(
  fingerprint: string,
  discordId?: string,
  reason?: string
): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('banned_fingerprints')
      .insert({
        fingerprint,
        discord_id: discordId || null,
        reason: reason || null,
        created_at: new Date().toISOString()
      });
    
    if (error) {
      // Si l'erreur est "duplicate key", ignorer (déjà banni)
      if (error.code === '23505') {
        console.log('✅ Fingerprint already in blacklist:', fingerprint.substring(0, 8) + '...');
        return;
      }
      // Si la table n'existe pas, logger et ne pas throw (pour ne pas bloquer le processus)
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        console.error('❌ Table banned_fingerprints does not exist! Please run create_banned_tables.sql');
        console.error('⚠️ Fingerprint NOT saved:', fingerprint.substring(0, 8) + '...');
        return; // Ne pas throw pour ne pas bloquer le processus
      }
      console.error('❌ Error adding fingerprint to blacklist:', error);
      throw error;
    } else {
      console.log('✅ Fingerprint added to blacklist:', { 
        fingerprint: fingerprint.substring(0, 8) + '...', 
        discordId, 
        reason 
      });
    }
  } catch (error) {
    console.error('❌ Exception adding fingerprint to blacklist:', error);
    // Ne pas throw pour ne pas bloquer le processus si la table n'existe pas
    if (error instanceof Error && error.message?.includes('does not exist')) {
      return;
    }
    throw error;
  }
}

/**
 * Ajouter une IP à la blacklist
 */
export async function addIPToBlacklist(
  ip: string,
  discordId?: string,
  reason?: string
): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('banned_ips')
      .insert({
        ip,
        discord_id: discordId || null,
        reason: reason || null,
        created_at: new Date().toISOString()
      });
    
    if (error) {
      // Si l'erreur est "duplicate key", ignorer (déjà banni)
      if (error.code === '23505') {
        console.log('✅ IP already in blacklist:', ip);
        return;
      }
      // Si la table n'existe pas, logger et ne pas throw (pour ne pas bloquer le processus)
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        console.error('❌ Table banned_ips does not exist! Please run create_banned_tables.sql');
        console.error('⚠️ IP NOT saved:', ip);
        return; // Ne pas throw pour ne pas bloquer le processus
      }
      console.error('❌ Error adding IP to blacklist:', error);
      throw error;
    } else {
      console.log('✅ IP added to blacklist:', { ip, discordId, reason });
    }
  } catch (error) {
    console.error('❌ Exception adding IP to blacklist:', error);
    // Ne pas throw pour ne pas bloquer le processus si la table n'existe pas
    if (error instanceof Error && error.message?.includes('does not exist')) {
      return;
    }
    throw error;
  }
}

/**
 * Supprimer tous les fingerprints associés à un Discord ID
 */
export async function removeFingerprintsFromBlacklist(discordId: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('banned_fingerprints')
      .delete()
      .eq('discord_id', discordId);
    
    if (error) {
      // Si la table n'existe pas, ignorer
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        console.warn('⚠️ Table banned_fingerprints does not exist');
        return;
      }
      throw error;
    }
    console.log('✅ Removed fingerprints from blacklist for:', discordId);
  } catch (error) {
    console.error('❌ Error removing fingerprints from blacklist:', error);
    throw error;
  }
}

/**
 * Supprimer toutes les IPs associées à un Discord ID
 */
export async function removeIPsFromBlacklist(discordId: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('banned_ips')
      .delete()
      .eq('discord_id', discordId);
    
    if (error) {
      // Si la table n'existe pas, ignorer
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        console.warn('⚠️ Table banned_ips does not exist');
        return;
      }
      throw error;
    }
    console.log('✅ Removed IPs from blacklist for:', discordId);
  } catch (error) {
    console.error('❌ Error removing IPs from blacklist:', error);
    throw error;
  }
}

// ===== FONCTIONS D'ADMINISTRATION DE LA BLACKLIST =====

// Fonction pour récupérer tous les utilisateurs spéciaux (blacklist/whitelist)
export async function getSpecialUsers(): Promise<SpecialUser[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('retard')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) return [];
    
    // Convertir les données vers le format SpecialUser
    return (data || []).map((item: any) => ({
      discord_id: item.discord,
      status: 'black' as const,
      reason: item.reason || null,
      added_by: item.added_by || null,
      created_at: item.created_at,
      updated_at: item.updated_at || item.created_at
    }));
  } catch (error) {
    return [];
  }
}

// Fonction pour ajouter ou mettre à jour un utilisateur spécial
export async function addOrUpdateSpecialUser(
  user: Omit<SpecialUser, 'created_at' | 'updated_at' | 'discord_info'>,
  fingerprint?: string,
  ip?: string
): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    
    // Vérifier si l'utilisateur existe déjà
    const { data: existing } = await supabase
      .from('retard')
      .select('*')
      .eq('discord', user.discord_id)
      .single();
    
    if (existing) {
      // Mettre à jour
      const { error } = await supabase
        .from('retard')
        .update({
          reason: user.reason || null,
          added_by: user.added_by || null,
          updated_at: new Date().toISOString()
        })
        .eq('discord', user.discord_id);
      
      if (error) throw error;
    } else {
      // Insérer
      const { error } = await supabase
        .from('retard')
        .insert({
          discord: user.discord_id,
          reason: user.reason || null,
          added_by: user.added_by || null
        });
      
      if (error) throw error;
    }
    
    // Mettre à jour la liste mémoire selon le statut
    try {
      const { addBannedUserToMemory, removeBannedUserFromMemory } = await import('@/lib/roles');
      if (user.status === 'black') {
        addBannedUserToMemory(user.discord_id);
        
        // Récupérer les derniers fingerprint/IP de l'utilisateur depuis les tables de tracking
        console.log('📋 [BAN] Fetching user fingerprints/IPs for:', user.discord_id);
        const userFingerprints = await getUserFingerprints(user.discord_id, 5);
        const userIPs = await getUserIPs(user.discord_id, 5);
        console.log('📋 [BAN] Found:', {
          fingerprints: userFingerprints.length,
          ips: userIPs.length,
          fingerprintsList: userFingerprints.map(f => f.substring(0, 8) + '...'),
          ipsList: userIPs
        });
        
        // Vérifier ce qui est déjà dans les tables de ban (pour debug)
        try {
          const { data: existingFps, error: fpError } = await supabase
            .from('banned_fingerprints')
            .select('fingerprint')
            .limit(10);
          const { data: existingIPs, error: ipError } = await supabase
            .from('banned_ips')
            .select('ip')
            .limit(10);
          console.log('📊 [BAN] Current ban list:', {
            bannedFingerprints: existingFps?.map((f: any) => f.fingerprint.substring(0, 8) + '...') || [],
            bannedIPs: existingIPs?.map((i: any) => i.ip) || [],
            fpError: fpError?.message,
            ipError: ipError?.message
          });
        } catch (error) {
          console.error('❌ [BAN] Error checking ban list:', error);
        }
        
        // Ajouter le fingerprint fourni en paramètre s'il existe
        const fingerprintsToBan = fingerprint ? [fingerprint, ...userFingerprints] : userFingerprints;
        const ipsToBan = ip && ip !== 'unknown' ? [ip, ...userIPs] : userIPs;
        
        console.log('📝 [BAN] Adding fingerprints to ban list:', {
          discordId: user.discord_id,
          fingerprints: fingerprintsToBan.map(f => f.substring(0, 8) + '...'),
          count: fingerprintsToBan.length
        });
        
        // Ajouter tous les fingerprints à la blacklist
        for (const fp of fingerprintsToBan) {
          try {
            await addFingerprintToBlacklist(fp, user.discord_id, user.reason || undefined);
            console.log('✅ [BAN] Fingerprint added:', fp.substring(0, 8) + '...');
          } catch (error) {
            console.error('❌ [BAN] Failed to add fingerprint:', fp.substring(0, 8) + '...', error);
            // Ignorer les erreurs (peut déjà être banni ou table n'existe pas)
          }
        }
        
        console.log('📝 [BAN] Adding IPs to ban list:', {
          discordId: user.discord_id,
          ips: ipsToBan,
          count: ipsToBan.length
        });
        
        // Ajouter toutes les IPs à la blacklist
        for (const userIP of ipsToBan) {
          try {
            await addIPToBlacklist(userIP, user.discord_id, user.reason || undefined);
            console.log('✅ [BAN] IP added:', userIP);
          } catch (error) {
            console.error('❌ [BAN] Failed to add IP:', userIP, error);
            // Ignorer les erreurs (peut déjà être banni ou table n'existe pas)
          }
        }
        
        console.log('✅ [BAN] Banned user fingerprints/IPs:', {
          discordId: user.discord_id,
          fingerprints: fingerprintsToBan.length,
          ips: ipsToBan.length
        });
      } else if (user.status === 'white') {
        removeBannedUserFromMemory(user.discord_id);
      }
    } catch (importError) {
      // Ignorer les erreurs d'import
    }
  } catch (error) {
    throw error;
  }
}

// Fonction pour supprimer un utilisateur spécial
export async function removeSpecialUser(discordId: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('retard')
      .delete()
      .eq('discord', discordId);
    
    if (error) throw error;
    
    // Retirer de la liste mémoire
    try {
      const { removeBannedUserFromMemory } = await import('@/lib/roles');
      removeBannedUserFromMemory(discordId);
    } catch (importError) {
      // Ignorer les erreurs d'import
    }
  } catch (error) {
    throw error;
  }
}

// ===== FONCTIONS DE GESTION DES SUGGESTIONS =====

// Interface pour une suggestion
export interface Suggestion {
  id: string; // UUID
  user_id: string;
  subject: string | null;
  game: string | null;
  type: string | null;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

// Fonction pour créer une suggestion
export async function createSuggestion(data: {
  user_id: string;
  subject?: string | null;
  game?: string | null;
  type?: string | null;
}): Promise<string> {
  try {
    const supabase = getSupabaseClient();
    const { data: result, error } = await supabase
      .from('suggestion')
      .insert({
        user_id: data.user_id,
        subject: data.subject || null,
        game: data.game || null,
        type: data.type || null,
        archived: false
      })
      .select('id')
      .single();
    
    if (error || !result) throw error;
    return result.id;
  } catch (error) {
    throw error;
  }
}

// Fonction pour récupérer toutes les suggestions (non archivées par défaut)
export async function getAllSuggestions(includeArchived: boolean = false): Promise<Suggestion[]> {
  try {
    const supabase = getSupabaseClient();
    let query = supabase
      .from('suggestion')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!includeArchived) {
      query = query.eq('archived', false);
    }
    
    const { data, error } = await query;
    
    if (error) return [];
    return (data || []) as Suggestion[];
  } catch (error) {
    return [];
  }
}

// Fonction pour récupérer les suggestions archivées
export async function getArchivedSuggestions(): Promise<Suggestion[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('suggestion')
      .select('*')
      .eq('archived', true)
      .order('created_at', { ascending: false });
    
    if (error) return [];
    return (data || []) as Suggestion[];
  } catch (error) {
    return [];
  }
}

// Fonction pour archiver une suggestion
export async function archiveSuggestion(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('suggestion')
      .update({ archived: true, updated_at: new Date().toISOString() })
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// Fonction pour récupérer une suggestion par ID
export async function getSuggestionById(id: string): Promise<Suggestion | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('suggestion')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error || !data) return null;
    return data as Suggestion;
  } catch (error) {
    return null;
  }
}
