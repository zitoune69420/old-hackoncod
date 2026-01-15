import { NextRequest, NextResponse } from 'next/server';
import { requireCsrfToken } from '@/lib/csrf';

/**
 * Middleware pour vérifier le token CSRF sur les routes API mutantes
 * Exclut certaines routes qui n'ont pas besoin de CSRF (auth, etc.)
 */
export async function csrfMiddleware(request: NextRequest): Promise<NextResponse | null> {
  // Appliquer uniquement aux routes API
  if (!request.nextUrl.pathname.startsWith('/api/')) {
    return null;
  }
  
  // Exclure certaines routes qui gèrent leur propre authentification
  const excludedPaths = [
    '/api/auth/', // NextAuth gère sa propre sécurité
    '/api/csrf-token', // Route pour obtenir le token
    '/api/check-ban', // Route appelée par le middleware, pas besoin de CSRF
  ];
  
  const pathname = request.nextUrl.pathname;
  if (excludedPaths.some(path => pathname.startsWith(path))) {
    return null; // Pas de vérification CSRF pour ces routes
  }
  
  // Vérifier le token CSRF
  const csrfCheck = await requireCsrfToken(request);
  
  if (!csrfCheck.valid) {
    return NextResponse.json(
      { 
        error: csrfCheck.error || 'CSRF token validation failed',
        code: 'CSRF_ERROR',
        hint: 'Please include the x-csrf-token header with a valid token from /api/csrf-token'
      },
      { status: 403 }
    );
  }
  
  return null; // Pas d'erreur, continuer
}

