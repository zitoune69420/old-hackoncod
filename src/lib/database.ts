import mysql from 'mysql2/promise';
import { Cheat } from '@/types/cheat';
import { Game } from '@/types/game';
import { Video } from '@/types/video';
import { Review } from '@/types/review';
import { FileRecord } from '@/types/file';
import { SecurityLog } from '@/types/security-log';
import { SpecialUser } from '@/types/special-user';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from './supabase';

const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: parseInt(process.env.DB_PORT || '3306'),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

// Créer un pool de connexions
const pool = mysql.createPool(dbConfig);

export default pool;

// Fonction pour exécuter des requêtes
export async function query(sql: string, params?: any[]) {
  try {
    const [rows] = await pool.execute(sql, params);
    return rows;
  } catch (error) {
    console.error("Error");
    throw error;
  }
}

// Fonction pour trouver un utilisateur par email
export async function findUserByEmail(email: string) {
  const sql = 'SELECT * FROM users WHERE email = ?';
  const [rows] = await pool.execute(sql, [email]);
  return Array.isArray(rows) ? rows[0] : null;
}

// Fonction pour créer un utilisateur
export async function createUser(email: string, password: string, name: string) {
  const sql = 'INSERT INTO users (email, password, name, created_at) VALUES (?, ?, ?, NOW())';
  const [result] = await pool.execute(sql, [email, password, name]);
  return result;
}

// Fonction pour récupérer le dernier cheat ajouté
export async function getLastCheatAdded(): Promise<Cheat | null> {
  const sql = 'SELECT * FROM cheats ORDER BY id DESC LIMIT 1';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? rows[0] as Cheat : null;
}

// Fonction pour récupérer le dernier game ajouté
export async function getLastGameAdded(): Promise<Game | null> {
  const sql = 'SELECT * FROM games ORDER BY created_at DESC LIMIT 1';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? rows[0] as Game : null;
}

// Fonction pour récupérer le dernier video ajouté
export async function getLastVideoAdded(): Promise<Video | null> {
  const sql = 'SELECT * FROM videos ORDER BY created_at DESC LIMIT 1';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? rows[0] as Video : null;
}

// Fonction pour récupérer le nombre de cheats
export async function getCountCheats(): Promise<number> {
  const sql = 'SELECT COUNT(*) as count FROM cheats';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? (rows[0] as any).count : 0;
}

// Fonction pour récupérer le nombre de games
export async function getCountGames(): Promise<number> {
  const sql = 'SELECT COUNT(*) as count FROM games';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? (rows[0] as any).count : 0;
}

// Fonction pour récupérer le nombre de videos
export async function getCountVideos(): Promise<number> {
  const sql = 'SELECT COUNT(*) as count FROM videos';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? (rows[0] as any).count : 0;
}

// Fonction pour récupérer le nombre de reviews
export async function getCountReviews(): Promise<number> {
  const sql = 'SELECT COUNT(*) as count FROM avis';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? (rows[0] as any).count : 0;
}

// Fonction pour récupérer les cheats en fonction du jeu
export async function getCheatsByGame(game: string): Promise<Cheat[]> {
  const sql = 'SELECT * FROM cheats WHERE call_of_duty = ?';
  const [rows] = await pool.execute(sql, [game]);
  return Array.isArray(rows) ? rows as Cheat[] : [];
}

// Fonction pour récupérer les games
export async function getGames(): Promise<Game[]> {
  const sql = 'SELECT * FROM games';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? rows as Game[] : [];
}

// Fonction pour récupérer les vidéos
export async function getVideos(): Promise<Video[]> {
  try {
    console.log('🎥 [Database] Récupération des videos depuis Supabase...');
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('videos')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ [Database] Erreur lors de la récupération des videos:', error);
      return [];
    }

    console.log(`✅ [Database] ${data?.length || 0} videos récupérées`);
    return data || [];
  } catch (error) {
    console.error('💥 [Database] Erreur générale getVideos:', error);
    return [];
  }
}

// Fonction pour récupérer les avis
export async function getReviews(): Promise<any[]> {
  try {
    console.log('⭐ [Database] Récupération des reviews depuis Supabase...');
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('avis')
      .select('*')
      .order('date_created', { ascending: false });

    if (error) {
      console.error('❌ [Database] Erreur lors de la récupération des reviews:', error);
      return [];
    }

    console.log(`✅ [Database] ${data?.length || 0} reviews récupérées`);
    return data || [];
  } catch (error) {
    console.error('💥 [Database] Erreur générale getReviews:', error);
    return [];
  }
}

// Fonction pour ajouter un avis
export async function addReview(review: { user_name: string; message: string; note: number; date_created: Date }): Promise<void> {
  const sql = 'INSERT INTO avis (user_name, message, note, date_created) VALUES (?, ?, ?, ?)';
  await pool.execute(sql, [review.user_name, review.message, review.note, review.date_created]);
}

// Fonction pour récupérer les discussions du forum
export async function getDiscussions(): Promise<any[]> {
  try {
    console.log('💬 [Database] Récupération des discussions depuis Supabase...');
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('discussions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ [Database] Erreur lors de la récupération des discussions:', error);
      return [];
    }

    console.log(`✅ [Database] ${data?.length || 0} discussions récupérées`);
    return data || [];
  } catch (error) {
    console.error('💥 [Database] Erreur générale getDiscussions:', error);
    return [];
  }
}

// ===== FONCTIONS D'ADMINISTRATION DES CHEATS =====

// Fonction pour récupérer tous les cheats (admin)
export async function getAllCheats(): Promise<Cheat[]> {
  const sql = 'SELECT * FROM cheats ORDER BY id DESC';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? rows as Cheat[] : [];
}

// Fonction pour ajouter un cheat (admin)
export async function addCheat(cheat: Omit<Cheat, 'id'>): Promise<void> {
  const sql = `INSERT INTO cheats (name, mode, extension, platform, call_of_duty, crack, client, vip, link, statut) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
  await pool.execute(sql, [
    cheat.name,
    cheat.mode,
    cheat.extension,
    cheat.platform,
    cheat.call_of_duty,
    cheat.crack,
    cheat.client,
    cheat.vip,
    cheat.link,
    cheat.statut
  ]);
}

// Fonction pour mettre à jour un cheat (admin)
export async function updateCheat(id: number, cheat: Omit<Cheat, 'id'>): Promise<void> {
  const sql = `UPDATE cheats SET 
               name = ?, mode = ?, extension = ?, platform = ?, call_of_duty = ?, 
               crack = ?, client = ?, vip = ?, link = ?, statut = ?
               WHERE id = ?`;
  await pool.execute(sql, [
    cheat.name,
    cheat.mode,
    cheat.extension,
    cheat.platform,
    cheat.call_of_duty,
    cheat.crack,
    cheat.client,
    cheat.vip,
    cheat.link,
    cheat.statut,
    id
  ]);
}

// Fonction pour supprimer un cheat (admin)
export async function deleteCheat(id: number): Promise<void> {
  const sql = 'DELETE FROM cheats WHERE id = ?';
  await pool.execute(sql, [id]);
}

// Fonction pour récupérer un utilisateur de la blacklist
export async function getUserFromBlacklist(userId: string): Promise<boolean> {
  const sql = 'SELECT * FROM `users_specials` WHERE discord_id = ? AND status = "black"';
  const [rows] = await pool.execute(sql, [userId]);
  return Array.isArray(rows) && rows.length > 0;
}

// Fonction pour ajouter un utilisateur à la blacklist
export async function addUserToBlacklist(userId: string, reason?: string, addedBy?: string): Promise<void> {
  const sql = 'INSERT INTO `users_specials` (discord_id, status, reason, added_by, created_at, updated_at) VALUES (?, "black", ?, ?, NOW(), NOW())';
  await pool.execute(sql, [userId, reason || 'No reason provided', addedBy || 'system']);
}

// Fonction pour retirer un utilisateur de la blacklist
export async function removeUserFromBlacklist(userId: string): Promise<void> {
  const sql = 'DELETE FROM `users_specials` WHERE discord_id = ? AND status = "black"';
  await pool.execute(sql, [userId]);
}

// Fonction pour obtenir les détails d'un utilisateur spécial
export async function getUserSpecialStatus(userId: string): Promise<{ status: string; reason: string | null; addedBy: string | null; createdAt: string } | null> {
  const sql = 'SELECT status, reason, added_by, created_at FROM `users_specials` WHERE discord_id = ?';
  const [rows] = await pool.execute(sql, [userId]);
  return Array.isArray(rows) && rows.length > 0 ? rows[0] as any : null;
}

// ===== FONCTIONS D'ADMINISTRATION DES GAMES =====

// Fonction pour récupérer tous les games (admin)
export async function getAllGames(): Promise<Game[]> {
  const sql = 'SELECT * FROM games ORDER BY id DESC';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? rows as Game[] : [];
}

// Fonction pour ajouter un game (admin)
export async function addGame(game: Omit<Game, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  const sql = `INSERT INTO games (title, description, img, steam_link, download_link, client_link)
               VALUES (?, ?, ?, ?, ?, ?)`;
  await pool.execute(sql, [
    game.title,
    game.description,
    game.img,
    game.steam_link,
    game.download_link,
    game.client_link
  ]);
}

// Fonction pour mettre à jour un game (admin)
export async function updateGame(id: number, game: Omit<Game, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  const sql = `UPDATE games SET
               title = ?, description = ?, img = ?, steam_link = ?,
               download_link = ?, client_link = ?
               WHERE id = ?`;
  await pool.execute(sql, [
    game.title,
    game.description,
    game.img,
    game.steam_link,
    game.download_link,
    game.client_link,
    id
  ]);
}

// Fonction pour supprimer un game (admin)
export async function deleteGame(id: number): Promise<void> {
  const sql = 'DELETE FROM games WHERE id = ?';
  await pool.execute(sql, [id]);
}

// ===== FONCTIONS D'ADMINISTRATION DES VIDEOS =====

// Fonction pour ajouter un video (admin)
export async function addVideo(video: Omit<Video, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  const sql = `INSERT INTO videos (title, description, link, img)
               VALUES (?, ?, ?, ?)`;
  await pool.execute(sql, [
    video.title,
    video.description,
    video.link,
    video.img
  ]);
}

// Fonction pour mettre à jour un video (admin)
export async function updateVideo(id: number, video: Omit<Video, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  const sql = `UPDATE videos SET
               title = ?, description = ?, link = ?, img = ?
               WHERE id = ?`;
  await pool.execute(sql, [
    video.title,
    video.description,
    video.link,
    video.img,
    id
  ]);
}

// Fonction pour supprimer un video (admin)
export async function deleteVideo(id: number): Promise<void> {
  const sql = 'DELETE FROM videos WHERE id = ?';
  await pool.execute(sql, [id]);
}

// ===== FONCTIONS D'ADMINISTRATION DES REVIEWS =====

// Fonction pour récupérer tous les reviews (admin)
export async function getAllReviews(): Promise<Review[]> {
  try {
    console.log('⭐ [Database] Récupération de tous les reviews (admin) depuis Supabase...');
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('avis')
      .select('*')
      .order('id', { ascending: false });

    if (error) {
      console.error('❌ [Database] Erreur lors de la récupération des reviews:', error);
      return [];
    }

    console.log(`✅ [Database] ${data?.length || 0} reviews récupérées`);
    return data || [];
  } catch (error) {
    console.error('💥 [Database] Erreur générale getAllReviews:', error);
    return [];
  }
}

// Fonction pour mettre à jour un review (admin)
export async function updateReview(id: number, review: Omit<Review, 'id' | 'date_created'>): Promise<void> {
  const sql = `UPDATE avis SET
               user_name = ?, message = ?, note = ?
               WHERE id = ?`;
  await pool.execute(sql, [
    review.user_name,
    review.message,
    review.note,
    id
  ]);
}

// Fonction pour supprimer un review (admin)
export async function deleteReview(id: number): Promise<void> {
  const sql = 'DELETE FROM avis WHERE id = ?';
  await pool.execute(sql, [id]);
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
      console.error('Error');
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
          // On stocke le chemin interne dans le bucket ; l’API exposera une vraie URL publique
          path: item.name,
          createdAt: item.created_at || new Date().toISOString(),
        };
      });

    return files;
  } catch (error) {
    console.error('Error');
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
      console.error('Error');
      throw error;
    }
  } catch (error) {
    console.error('Error');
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
      console.error('Error');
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
    console.error('Error');
    return null;
  }
}

// ===== FONCTIONS D'ADMINISTRATION DES LOGS =====

// Fonction pour récupérer les logs de sécurité (admin)
export async function getSecurityLogs(page: number = 1, pageSize: number = 20, filters?: {
  discord_id?: string;
  action_type?: string;
}): Promise<{ logs: SecurityLog[]; total: number }> {
  try {
    let sql = 'SELECT * FROM security_logs';
    const params: any[] = [];
    const conditions: string[] = [];

    if (filters?.discord_id) {
      conditions.push('discord_id = ?');
      params.push(filters.discord_id);
    }

    if (filters?.action_type) {
      conditions.push('action_type = ?');
      params.push(filters.action_type);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    // Compter le total
    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total');
    const [countRows] = await pool.execute(countSql, params);
    const total = Array.isArray(countRows) && countRows.length > 0 ? (countRows[0] as any).total : 0;

    // Ajouter la pagination et le tri
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(pageSize, (page - 1) * pageSize);

    const [rows] = await pool.execute(sql, params);
    const logs = Array.isArray(rows) ? rows as SecurityLog[] : [];

    return { logs, total };
  } catch (error) {
    console.error("Error");
    return { logs: [], total: 0 };
  }
}

// Fonction pour ajouter un log de sécurité
export async function addSecurityLog(log: Omit<SecurityLog, 'id' | 'created_at'>): Promise<void> {
  try {
    const sql = `INSERT INTO security_logs (action_type, action_id, discord_id, ip, user_agent, browser_id, path, referrer, extra)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    await pool.execute(sql, [
      log.action_type,
      log.action_id || null,
      log.discord_id || null,
      log.ip || null,
      log.user_agent || null,
      log.browser_id || null,
      log.path || null,
      log.referrer || null,
      log.extra ? JSON.stringify(log.extra) : null
    ]);
  } catch (error) {
    console.error("Error");
    // Ne pas throw l'erreur pour éviter de casser l'application
  }
}

// ===== FONCTIONS D'ADMINISTRATION DE LA BLACKLIST =====

// Fonction pour récupérer tous les utilisateurs spéciaux (blacklist/whitelist)
export async function getSpecialUsers(): Promise<SpecialUser[]> {
  try {
    const sql = 'SELECT * FROM users_specials ORDER BY created_at DESC';
    const [rows] = await pool.execute(sql);
    return Array.isArray(rows) ? rows as SpecialUser[] : [];
  } catch (error) {
    console.error("Error");
    return [];
  }
}

// Fonction pour ajouter ou mettre à jour un utilisateur spécial
export async function addOrUpdateSpecialUser(user: Omit<SpecialUser, 'created_at' | 'updated_at' | 'discord_info'>): Promise<void> {
  try {
    const sql = `INSERT INTO users_specials (discord_id, status, reason, added_by) 
                 VALUES (?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE 
                 status = VALUES(status), 
                 reason = VALUES(reason), 
                 added_by = VALUES(added_by),
                 updated_at = CURRENT_TIMESTAMP`;
    await pool.execute(sql, [
      user.discord_id,
      user.status,
      user.reason || null,
      user.added_by || null
    ]);
  } catch (error) {
    console.error("Error");
    throw error;
  }
}

// Fonction pour supprimer un utilisateur spécial
export async function removeSpecialUser(discordId: string): Promise<void> {
  try {
    const sql = 'DELETE FROM users_specials WHERE discord_id = ?';
    await pool.execute(sql, [discordId]);
  } catch (error) {
    console.error("Error");
    throw error;
  }
}

// ===== FONCTIONS DE GESTION DES SUGGESTIONS =====

// Interface pour une suggestion
export interface Suggestion {
  id: number;
  user_id: string;
  user_name: string | null;
  thing_to_add: string | null;
  need_to_add_game: boolean;
  game_to_add: string | null;
  suggestion_type: 'cheat' | 'game' | 'other';
  archived: boolean;
  created_at: Date;
  updated_at: Date;
}

// Fonction pour créer une suggestion
export async function createSuggestion(data: {
  user_id: string;
  user_name?: string | null;
  thing_to_add?: string | null;
  need_to_add_game?: boolean;
  game_to_add?: string | null;
  suggestion_type: 'cheat' | 'game' | 'other';
}): Promise<number> {
  try {
    const sql = `INSERT INTO suggestions (user_id, user_name, thing_to_add, need_to_add_game, game_to_add, suggestion_type)
                 VALUES (?, ?, ?, ?, ?, ?)`;
    const [result] = await pool.execute(sql, [
      data.user_id,
      data.user_name || null,
      data.thing_to_add || null,
      data.need_to_add_game ? 1 : 0,
      data.game_to_add || null,
      data.suggestion_type
    ]) as any;
    return result.insertId;
  } catch (error) {
    console.error("Error");
    throw error;
  }
}

// Fonction pour récupérer toutes les suggestions (non archivées par défaut)
export async function getAllSuggestions(includeArchived: boolean = false): Promise<Suggestion[]> {
  try {
    const sql = includeArchived 
      ? 'SELECT * FROM suggestions ORDER BY created_at DESC'
      : 'SELECT * FROM suggestions WHERE archived = 0 ORDER BY created_at DESC';
    const [rows] = await pool.execute(sql);
    return Array.isArray(rows) ? rows.map((row: any) => ({
      ...row,
      need_to_add_game: Boolean(row.need_to_add_game),
      archived: Boolean(row.archived),
      created_at: new Date(row.created_at),
      updated_at: new Date(row.updated_at)
    })) as Suggestion[] : [];
  } catch (error) {
    console.error("Error");
    return [];
  }
}

// Fonction pour récupérer les suggestions archivées
export async function getArchivedSuggestions(): Promise<Suggestion[]> {
  try {
    const sql = 'SELECT * FROM suggestions WHERE archived = 1 ORDER BY created_at DESC';
    const [rows] = await pool.execute(sql);
    return Array.isArray(rows) ? rows.map((row: any) => ({
      ...row,
      need_to_add_game: Boolean(row.need_to_add_game),
      archived: Boolean(row.archived),
      created_at: new Date(row.created_at),
      updated_at: new Date(row.updated_at)
    })) as Suggestion[] : [];
  } catch (error) {
    console.error("Error");
    return [];
  }
}

// Fonction pour archiver une suggestion
export async function archiveSuggestion(id: number): Promise<void> {
  try {
    const sql = 'UPDATE suggestions SET archived = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
    await pool.execute(sql, [id]);
  } catch (error) {
    console.error("Error");
    throw error;
  }
}

// Fonction pour récupérer une suggestion par ID
export async function getSuggestionById(id: number): Promise<Suggestion | null> {
  try {
    const sql = 'SELECT * FROM suggestions WHERE id = ?';
    const [rows] = await pool.execute(sql, [id]);
    if (Array.isArray(rows) && rows.length > 0) {
      const row = rows[0] as any;
      return {
        ...row,
        need_to_add_game: Boolean(row.need_to_add_game),
        archived: Boolean(row.archived),
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      } as Suggestion;
    }
    return null;
  } catch (error) {
    console.error("Error");
    return null;
  }
}