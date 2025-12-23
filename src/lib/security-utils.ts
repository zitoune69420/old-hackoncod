import { NextResponse } from 'next/server';

/**
 * Valide un UUID v4
 */
export function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * Sanitize une chaîne de caractères pour prévenir les injections
 */
export function sanitizeString(input: string | null | undefined, maxLength: number = 255): string {
  if (!input) return '';
  
  // Convertir en string et trim
  let sanitized = String(input).trim();
  
  // Limiter la longueur
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }
  
  // Supprimer les caractères de contrôle et les caractères dangereux
  sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, '');
  
  // Supprimer les balises HTML potentielles
  sanitized = sanitized.replace(/<[^>]*>/g, '');
  
  return sanitized;
}

/**
 * Valide et sanitize un nombre
 */
export function sanitizeNumber(input: any, min: number = 0, max: number = Number.MAX_SAFE_INTEGER): number | null {
  if (input === null || input === undefined) return null;
  
  const num = typeof input === 'number' ? input : parseFloat(String(input));
  
  if (isNaN(num)) return null;
  if (num < min || num > max) return null;
  
  return Math.round(num);
}

/**
 * Valide un paramètre de requête numérique avec limites
 */
export function validateNumericParam(
  value: string | null,
  defaultValue: number,
  min: number = 1,
  max: number = 1000
): number {
  if (!value) return defaultValue;
  
  const parsed = parseInt(value, 10);
  
  if (isNaN(parsed)) return defaultValue;
  if (parsed < min) return min;
  if (parsed > max) return max;
  
  return parsed;
}

/**
 * Valide un paramètre de requête string avec longueur max
 */
export function validateStringParam(
  value: string | null,
  defaultValue: string | null = null,
  maxLength: number = 255
): string | null {
  if (!value) return defaultValue;
  
  const sanitized = sanitizeString(value, maxLength);
  return sanitized.length > 0 ? sanitized : defaultValue;
}

/**
 * Ajoute les headers de sécurité HTTP
 */
export function addSecurityHeaders(response: NextResponse): NextResponse {
  // Headers de sécurité
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  // Content Security Policy basique
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:;"
  );
  
  return response;
}

/**
 * Valide les paramètres de pagination
 */
export function validatePaginationParams(
  pageParam: string | null,
  limitParam: string | null,
  maxLimit: number = 100
): { page: number; limit: number } {
  const page = validateNumericParam(pageParam, 1, 1, 1000);
  const limit = validateNumericParam(limitParam, 20, 1, maxLimit);
  
  return { page, limit };
}

/**
 * Valide un ID de requête (UUID ou nombre)
 */
export function validateId(id: string | null | undefined, type: 'uuid' | 'number' = 'uuid'): boolean {
  if (!id) return false;
  
  if (type === 'uuid') {
    return isValidUUID(id);
  } else {
    const num = parseInt(id, 10);
    return !isNaN(num) && num > 0;
  }
}

/**
 * Rate limiting simple en mémoire (pour développement)
 * En production, utiliser Redis ou un service dédié
 */
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(
  identifier: string,
  maxRequests: number = 100,
  windowMs: number = 15 * 60 * 1000 // 15 minutes
): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now();
  const record = rateLimitMap.get(identifier);
  
  if (!record || now > record.resetTime) {
    // Nouvelle fenêtre
    rateLimitMap.set(identifier, {
      count: 1,
      resetTime: now + windowMs
    });
    return { allowed: true, remaining: maxRequests - 1, resetTime: now + windowMs };
  }
  
  if (record.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetTime: record.resetTime };
  }
  
  record.count++;
  return { allowed: true, remaining: maxRequests - record.count, resetTime: record.resetTime };
}

/**
 * Nettoie le cache de rate limiting périodiquement
 */
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitMap.entries()) {
    if (now > value.resetTime) {
      rateLimitMap.delete(key);
    }
  }
}, 60 * 1000); // Nettoyage toutes les minutes

