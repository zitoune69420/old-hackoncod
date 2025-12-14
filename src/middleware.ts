import { auth } from "@/auth"
import { NextResponse } from "next/server"
import { rateLimitMiddleware } from "@/middleware-rate-limit"
import { csrfMiddleware } from "@/lib/csrf-middleware"

export default auth(async (req) => {
  // Appliquer le rate limiting sur les routes API
  if (req.nextUrl.pathname.startsWith('/api/')) {
    const rateLimitResponse = rateLimitMiddleware(req);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }
    
    // Appliquer la protection CSRF sur les routes API mutantes
    const csrfResponse = await csrfMiddleware(req);
    if (csrfResponse) {
      return csrfResponse;
    }
  }
  
  // Gérer les routes API et statiques
  if (req.nextUrl.pathname === '/blocked' || req.nextUrl.pathname.startsWith('/api')) {
    const response = NextResponse.next()
    response.headers.set('x-url', req.url)
    return response
  }

  // Vérifier la blacklist pour les utilisateurs authentifiés
  if (req.auth?.user?.id) {
    try {
      // Utiliser l'URL de la requête actuelle pour éviter SSRF
      // Construire l'URL relative à partir de l'URL de la requête
      const checkUrl = new URL('/api/check-blacklist', req.url);
      checkUrl.searchParams.set('userId', req.auth.user.id);
      
      // Valider que l'URL est bien locale (sécurité anti-SSRF)
      const urlHost = checkUrl.hostname;
      const requestHost = new URL(req.url).hostname;
      
      // Autoriser uniquement les requêtes vers le même host ou localhost
      if (urlHost !== requestHost && urlHost !== 'localhost' && urlHost !== '127.0.0.1') {
        console.error('❌ [Middleware] Tentative de SSRF bloquée:', urlHost);
        return NextResponse.next();
      }
      
      const response = await fetch(checkUrl.toString(), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.isBlacklisted) {
          return NextResponse.redirect(new URL('/blocked', req.url))
        }
      }
    } catch (error) {
      console.error("Error")
    }
  }

  const response = NextResponse.next()
  response.headers.set('x-url', req.url)
  
  return response
})

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
}
