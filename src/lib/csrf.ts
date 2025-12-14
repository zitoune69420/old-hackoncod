import { cookies } from 'next/headers';
import { randomBytes, timingSafeEqual as cryptoTimingSafeEqual } from 'crypto';
import { timingSafeEqual as customTimingSafeEqual } from './validation';

const CSRF_TOKEN_NAME = 'csrf-token';
const CSRF_HEADER_NAME = 'x-csrf-token';
const CSRF_TOKEN_LENGTH = 32;
const CSRF_TOKEN_MAX_AGE = 60 * 60 * 24; // 24 heures

/**
 * Génère un token CSRF sécurisé
 */
export function generateCsrfToken(): string {
  return randomBytes(CSRF_TOKEN_LENGTH).toString('hex');
}

/**
 * Récupère ou génère un token CSRF pour la session actuelle
 */
export async function getCsrfToken(): Promise<string> {
  const cookieStore = await cookies();
  const existingToken = cookieStore.get(CSRF_TOKEN_NAME);
  
  if (existingToken?.value) {
    return existingToken.value;
  }
  
  // Générer un nouveau token
  const newToken = generateCsrfToken();
  cookieStore.set(CSRF_TOKEN_NAME, newToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: CSRF_TOKEN_MAX_AGE,
    path: '/',
  });
  
  return newToken;
}

/**
 * Vérifie si le token CSRF fourni est valide
 */
export async function verifyCsrfToken(token: string | null): Promise<boolean> {
  if (!token) {
    return false;
  }
  
  const cookieStore = await cookies();
  const storedToken = cookieStore.get(CSRF_TOKEN_NAME);
  
  if (!storedToken?.value) {
    return false;
  }
  
  // Comparaison sécurisée (timing-safe) pour éviter les attaques par timing
  // Utiliser Buffer pour une comparaison timing-safe
  try {
    const a = Buffer.from(storedToken.value, 'utf8');
    const b = Buffer.from(token, 'utf8');
    if (a.length !== b.length) {
      return false;
    }
    return cryptoTimingSafeEqual(a, b);
  } catch {
    // Fallback sur comparaison custom si crypto.timingSafeEqual échoue
    return customTimingSafeEqual(storedToken.value, token);
  }
}

/**
 * Middleware pour vérifier le token CSRF sur les requêtes mutantes
 */
export async function requireCsrfToken(request: Request): Promise<{ valid: boolean; error?: string }> {
  const method = request.method;
  
  // Seulement pour les méthodes mutantes
  if (!['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
    return { valid: true };
  }
  
  // Récupérer le token depuis le header
  const token = request.headers.get(CSRF_HEADER_NAME);
  
  if (!token) {
    return { 
      valid: false, 
      error: 'CSRF token missing. Please include x-csrf-token header.' 
    };
  }
  
  const isValid = await verifyCsrfToken(token);
  
  if (!isValid) {
    return { 
      valid: false, 
      error: 'Invalid CSRF token. Please refresh the page and try again.' 
    };
  }
  
  return { valid: true };
}

