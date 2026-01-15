/**
 * Génère un hash SHA-256 en utilisant Web Crypto API (compatible Edge Runtime)
 */
async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Génère un fingerprint stable basé sur les headers de la requête
 * Utilise User-Agent + Accept-Language + Accept-Encoding pour créer un identifiant unique
 * Ce fingerprint est difficile à changer car il dépend de la configuration du navigateur
 * Compatible Edge Runtime (utilise Web Crypto API)
 */
export async function generateFingerprint(headers: Headers | Record<string, string | null>): Promise<string> {
  // Gérer les deux types de headers (Headers API ou objet)
  const getHeader = (name: string): string => {
    if (headers instanceof Headers) {
      return headers.get(name) || 'unknown';
    }
    return headers[name.toLowerCase()] || headers[name] || 'unknown';
  };
  
  const userAgent = getHeader('user-agent');
  const acceptLanguage = getHeader('accept-language');
  const acceptEncoding = getHeader('accept-encoding');
  const accept = getHeader('accept');
  
  // Créer une chaîne combinée
  const combined = `${userAgent}|${acceptLanguage}|${acceptEncoding}|${accept}`;
  
  // Générer un hash SHA-256 pour avoir un identifiant stable (Web Crypto API)
  const hash = await sha256(combined);
  
  // Retourner les 32 premiers caractères (assez pour être unique)
  return hash.substring(0, 32);
}

/**
 * Extrait l'IP réelle de la requête
 */
export function extractIP(headers: Headers | Record<string, string | null>): string {
  // Gérer les deux types de headers (Headers API ou objet)
  const getHeader = (name: string): string | null => {
    if (headers instanceof Headers) {
      return headers.get(name);
    }
    return headers[name.toLowerCase()] || headers[name] || null;
  };
  
  // Vérifier les headers proxy
  const forwardedFor = getHeader('x-forwarded-for');
  if (forwardedFor) {
    // Prendre la première IP (celle du client réel)
    return forwardedFor.split(',')[0].trim();
  }
  
  const realIP = getHeader('x-real-ip');
  if (realIP) {
    return realIP.trim();
  }
  
  return 'unknown';
}
