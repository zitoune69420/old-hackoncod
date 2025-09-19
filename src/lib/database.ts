import mysql from 'mysql2/promise';
import { Cheat } from '@/types/cheat';
import { Game } from '@/types/game';
import { Video } from '@/types/video';
import { Review } from '@/types/review';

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
    console.error('Erreur de base de données:', error);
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
  const sql = 'SELECT * FROM videos ORDER BY created_at DESC';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? rows as Video[] : [];
}

// Fonction pour récupérer les avis
export async function getReviews(): Promise<any[]> {
  const sql = 'SELECT * FROM avis ORDER BY date_created DESC';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? rows : [];
}

// Fonction pour ajouter un avis
export async function addReview(review: { user_name: string; message: string; note: number; date_created: Date }): Promise<void> {
  const sql = 'INSERT INTO avis (user_name, message, note, date_created) VALUES (?, ?, ?, ?)';
  await pool.execute(sql, [review.user_name, review.message, review.note, review.date_created]);
}

// Fonction pour récupérer les discussions du forum
export async function getDiscussions(): Promise<any[]> {
  const sql = 'SELECT * FROM discussions ORDER BY created_at DESC';
  const [rows] = await pool.execute(sql);
  return Array.isArray(rows) ? rows : [];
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