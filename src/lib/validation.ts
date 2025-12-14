/**
 * Utilitaires de validation et sanitization
 */

/**
 * Valide un email avec regex strict
 */
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') {
    return false;
  }
  
  // Regex RFC 5322 compliant (simplifiée mais stricte)
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  
  // Vérifier la longueur (RFC 5321: max 320 caractères)
  if (email.length > 320) {
    return false;
  }
  
  // Vérifier qu'il n'y a pas de caractères de contrôle
  if (/[\x00-\x1F\x7F]/.test(email)) {
    return false;
  }
  
  return emailRegex.test(email);
}

/**
 * Sanitize une chaîne de caractères (supprime les caractères de contrôle)
 */
export function sanitizeString(input: string, maxLength?: number): string {
  if (!input || typeof input !== 'string') {
    return '';
  }
  
  // Supprimer les caractères de contrôle
  let sanitized = input.replace(/[\x00-\x1F\x7F]/g, '');
  
  // Limiter la longueur si spécifié
  if (maxLength && sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }
  
  return sanitized.trim();
}

/**
 * Valide et sanitize un email
 */
export function validateAndSanitizeEmail(email: string): { valid: boolean; email?: string; error?: string } {
  if (!email || typeof email !== 'string') {
    return { valid: false, error: 'Email is required' };
  }
  
  const trimmed = email.trim();
  
  if (trimmed.length === 0) {
    return { valid: false, error: 'Email cannot be empty' };
  }
  
  if (trimmed.length > 320) {
    return { valid: false, error: 'Email is too long (max 320 characters)' };
  }
  
  if (!isValidEmail(trimmed)) {
    return { valid: false, error: 'Invalid email format' };
  }
  
  return { valid: true, email: trimmed.toLowerCase() };
}

/**
 * Comparaison timing-safe pour les tokens (protection contre timing attacks)
 */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  
  return result === 0;
}

