import mysql from 'mysql2/promise';
import { Cheat } from '@/types/cheat';
import { Game } from '@/types/game';
import { Video } from '@/types/video';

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