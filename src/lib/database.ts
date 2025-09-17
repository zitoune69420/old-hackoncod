import mysql from 'mysql2/promise';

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
