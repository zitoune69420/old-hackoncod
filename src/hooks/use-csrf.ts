import { useEffect, useState } from 'react';

/**
 * Hook pour récupérer et utiliser le token CSRF
 */
export function useCsrfToken() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchToken() {
      try {
        const response = await fetch('/api/csrf-token', {
          method: 'GET',
          credentials: 'include', // Important pour les cookies
        });

        if (!response.ok) {
          throw new Error('Failed to fetch CSRF token');
        }

        const data = await response.json();
        setToken(data.csrfToken);
        setError(null);
      } catch (err) {
        console.error('Error fetching CSRF token:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchToken();
  }, []);

  return { token, loading, error };
}

/**
 * Helper pour ajouter le header CSRF à une requête fetch
 */
export function withCsrfToken(
  url: string,
  options: RequestInit = {}
): [string, RequestInit] {
  // Récupérer le token depuis le cookie (si disponible côté client)
  // Sinon, il faudra passer le token explicitement
  const headers = new Headers(options.headers);
  
  // Le token sera ajouté dynamiquement par le code client
  // en utilisant useCsrfToken()
  
  return [url, {
    ...options,
    headers,
  }];
}

