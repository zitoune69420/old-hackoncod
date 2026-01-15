import { auth } from "@/auth"
import { NextResponse } from "next/server"
import { rateLimitMiddleware } from "@/middleware-rate-limit"
import { csrfMiddleware } from "@/lib/csrf-middleware"
import { generateFingerprint, extractIP } from "@/lib/fingerprint"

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
  
  // Gérer les routes API et statiques (sauf /api/check-ban qui doit être vérifiée)
  if (req.nextUrl.pathname === '/blocked' || 
      (req.nextUrl.pathname.startsWith('/api') && req.nextUrl.pathname !== '/api/check-ban')) {
    const response = NextResponse.next()
    response.headers.set('x-url', req.url)
    return response
  }

  // ===== VÉRIFICATION BAN VIA API =====
  try {
    const fingerprint = await generateFingerprint(req.headers);
    const ip = extractIP(req.headers);
    
    console.log('🔍 Middleware ban check:', { 
      path: req.nextUrl.pathname,
      fingerprint: fingerprint.substring(0, 8) + '...',
      ip,
      hasAuth: !!req.auth?.user?.id,
      userId: req.auth?.user?.id
    });
    
    // Construire l'URL de l'API de vérification
    const baseUrl = req.nextUrl.origin;
    const checkUrl = `${baseUrl}/api/check-ban`;
    
    // Appeler l'API de vérification avec les cookies de session
    const checkResponse = await fetch(checkUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': req.headers.get('cookie') || '',
        'x-forwarded-for': req.headers.get('x-forwarded-for') || '',
        'x-real-ip': req.headers.get('x-real-ip') || '',
        'user-agent': req.headers.get('user-agent') || '',
      },
      body: JSON.stringify({ fingerprint, ip }),
    });

    if (checkResponse.ok) {
      const result = await checkResponse.json();
      console.log('📊 Ban check result:', result);
      if (result.banned) {
        console.log('🚫 Blocked:', result.reason);
        return NextResponse.redirect(new URL('/blocked', req.url));
      }
    } else {
      console.error('❌ Ban check API error:', checkResponse.status, await checkResponse.text());
    }
  } catch (error) {
    // En cas d'erreur, continuer (ne pas bloquer par erreur)
    console.error('❌ Error in middleware ban check:', error);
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
