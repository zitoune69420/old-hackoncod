/**
 * Cache pour les URLs signées des images
 * Les URLs expirent après 1 heure, on cache pendant 50 minutes pour éviter les URLs expirées
 */
const IMAGE_CACHE_KEY = 'hackoncod_shop_images_cache';
const CACHE_DURATION = 50 * 60 * 1000; // 50 minutes en millisecondes

interface CachedImageUrl {
  url: string;
  timestamp: number;
}

/**
 * Récupère une URL d'image depuis le cache
 */
function getCachedImageUrl(imagePath: string): string | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const cacheData = localStorage.getItem(IMAGE_CACHE_KEY);
    if (!cacheData) return null;
    
    const cache: Record<string, CachedImageUrl> = JSON.parse(cacheData);
    const cached = cache[imagePath];
    
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.url;
    }
    
    // Supprimer l'entrée expirée
    if (cached) {
      delete cache[imagePath];
      localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(cache));
    }
    
    return null;
  } catch (error) {
    console.error('Error reading image cache:', error);
    return null;
  }
}

/**
 * Met en cache une URL d'image
 */
function setCachedImageUrl(imagePath: string, url: string): void {
  if (typeof window === 'undefined') return;
  
  try {
    const cacheData = localStorage.getItem(IMAGE_CACHE_KEY);
    const cache: Record<string, CachedImageUrl> = cacheData ? JSON.parse(cacheData) : {};
    
    cache[imagePath] = {
      url,
      timestamp: Date.now()
    };
    
    localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(cache));
  } catch (error) {
    console.error('Error writing image cache:', error);
    // Si le localStorage est plein, nettoyer les anciennes entrées
    try {
      const cacheData = localStorage.getItem(IMAGE_CACHE_KEY);
      if (cacheData) {
        const cache: Record<string, CachedImageUrl> = JSON.parse(cacheData);
        const now = Date.now();
        const cleanedCache: Record<string, CachedImageUrl> = {};
        
        // Garder seulement les entrées valides
        Object.entries(cache).forEach(([path, data]) => {
          if (now - data.timestamp < CACHE_DURATION) {
            cleanedCache[path] = data;
          }
        });
        
        localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(cleanedCache));
        
        // Réessayer d'ajouter la nouvelle entrée
        cleanedCache[imagePath] = {
          url,
          timestamp: Date.now()
        };
        localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(cleanedCache));
      }
    } catch (cleanupError) {
      console.error('Error cleaning image cache:', cleanupError);
    }
  }
}

/**
 * Obtient l'URL signée d'une image stockée dans Supabase Storage
 * Utilise un cache localStorage pour éviter de régénérer les URLs à chaque fois
 * @param imagePath Le chemin de l'image dans le bucket (ex: "shop-cheats/1234567890-image.jpg")
 * @returns L'URL signée de l'image ou null si le chemin est invalide
 */
export async function getShopImageUrl(imagePath: string | null | undefined): Promise<string | null> {
  if (!imagePath) return null;
  
  // Vérifier le cache d'abord
  const cachedUrl = getCachedImageUrl(imagePath);
  if (cachedUrl) {
    return cachedUrl;
  }
  
  try {
    const response = await fetch(`/api/shop/images?path=${encodeURIComponent(imagePath)}`);
    
    if (!response.ok) {
      console.error('Error fetching signed URL:', response.statusText);
      return null;
    }
    
    const data = await response.json();
    const url = data.url || null;
    
    // Mettre en cache l'URL si elle est valide
    if (url) {
      setCachedImageUrl(imagePath, url);
    }
    
    return url;
  } catch (error) {
    console.error('Error getting shop image URL:', error);
    return null;
  }
}

/**
 * Nettoie le cache des images (utile pour forcer le rafraîchissement)
 */
export function clearShopImageCache(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(IMAGE_CACHE_KEY);
  } catch (error) {
    console.error('Error clearing image cache:', error);
  }
}

/**
 * Nettoie les entrées expirées du cache
 */
export function cleanExpiredImageCache(): void {
  if (typeof window === 'undefined') return;
  
  try {
    const cacheData = localStorage.getItem(IMAGE_CACHE_KEY);
    if (!cacheData) return;
    
    const cache: Record<string, CachedImageUrl> = JSON.parse(cacheData);
    const now = Date.now();
    const cleanedCache: Record<string, CachedImageUrl> = {};
    
    Object.entries(cache).forEach(([path, data]) => {
      if (now - data.timestamp < CACHE_DURATION) {
        cleanedCache[path] = data;
      }
    });
    
    localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(cleanedCache));
  } catch (error) {
    console.error('Error cleaning expired image cache:', error);
  }
}

