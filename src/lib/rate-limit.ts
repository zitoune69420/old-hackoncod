import { NextRequest } from 'next/server';

interface RateLimitConfig {
  windowMs: number; // Fenêtre de temps en millisecondes
  maxRequests: number; // Nombre maximum de requêtes
  message?: string; // Message d'erreur personnalisé
}

interface RateLimitStore {
  count: number;
  resetTime: number;
}

// Store en mémoire pour le rate limiting
// En production, utiliser Redis pour un système distribué
const rateLimitStore = new Map<string, RateLimitStore>();

// Nettoyage périodique des entrées expirées
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitStore.entries()) {
    if (now > value.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}, 60000); // Nettoyer toutes les minutes

/**
 * Récupère l'IP de la requête
 */
function getClientIp(request: NextRequest): string {
  // Vérifier les headers proxy
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp;
  }
  
  // Fallback
  return 'unknown';
}

/**
 * Crée une clé unique pour le rate limiting
 */
function createRateLimitKey(ip: string, path: string, method: string): string {
  return `${ip}:${method}:${path}`;
}

/**
 * Vérifie et applique le rate limiting
 */
export function checkRateLimit(
  request: NextRequest,
  config: RateLimitConfig
): { allowed: boolean; remaining: number; resetTime: number; error?: string } {
  const ip = getClientIp(request);
  const path = request.nextUrl.pathname;
  const method = request.method;
  
  const key = createRateLimitKey(ip, path, method);
  const now = Date.now();
  
  // Récupérer ou créer l'entrée
  let entry = rateLimitStore.get(key);
  
  if (!entry || now > entry.resetTime) {
    // Nouvelle fenêtre ou fenêtre expirée
    entry = {
      count: 1,
      resetTime: now + config.windowMs,
    };
    rateLimitStore.set(key, entry);
    
    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetTime: entry.resetTime,
    };
  }
  
  // Incrémenter le compteur
  entry.count++;
  
  if (entry.count > config.maxRequests) {
    // Limite dépassée
    return {
      allowed: false,
      remaining: 0,
      resetTime: entry.resetTime,
      error: config.message || `Rate limit exceeded. Maximum ${config.maxRequests} requests per ${config.windowMs / 1000} seconds.`,
    };
  }
  
  return {
    allowed: true,
    remaining: config.maxRequests - entry.count,
    resetTime: entry.resetTime,
  };
}

/**
 * Configurations de rate limiting par type de route
 */
export const RATE_LIMIT_CONFIGS = {
  // Routes publiques (plus permissives)
  public: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100,
    message: 'Too many requests. Please slow down.',
  },
  
  // Routes authentifiées
  authenticated: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 60,
    message: 'Too many requests. Please slow down.',
  },
  
  // Routes admin (plus strictes)
  admin: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 30,
    message: 'Admin rate limit exceeded. Please slow down.',
  },
  
  // Routes critiques (très strictes)
  critical: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10,
    message: 'Critical operation rate limit exceeded. Please wait before retrying.',
  },
  
  // Upload de fichiers (très strict)
  upload: {
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 5,
    message: 'File upload rate limit exceeded. Please wait before uploading more files.',
  },
} as const;

/**
 * Helper pour obtenir la configuration selon le type de route
 */
export function getRateLimitConfig(path: string, method: string): RateLimitConfig {
  // Routes d'upload
  if (path.includes('/admin/files') && method === 'POST') {
    return RATE_LIMIT_CONFIGS.upload;
  }
  
  // Routes admin
  if (path.startsWith('/api/admin/')) {
    return RATE_LIMIT_CONFIGS.admin;
  }
  
  // Routes critiques (auth, ventes, etc.)
  if (
    path.startsWith('/api/auth/') ||
    path.startsWith('/api/ventes/') ||
    path.includes('/download')
  ) {
    return RATE_LIMIT_CONFIGS.critical;
  }
  
  // Routes authentifiées (par défaut pour /api)
  if (path.startsWith('/api/')) {
    return RATE_LIMIT_CONFIGS.authenticated;
  }
  
  // Routes publiques
  return RATE_LIMIT_CONFIGS.public;
}

