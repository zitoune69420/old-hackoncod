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
export async function addUserToBlacklist(userId: string, reason?: string, addedBy?: string): Promise<void> {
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
export async function addOrUpdateSpecialUser(user: Omit<SpecialUser, 'created_at' | 'updated_at' | 'discord_info'>): Promise<void> {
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
