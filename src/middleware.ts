import { auth } from "@/auth"
import { NextResponse } from "next/server"
import { rateLimitMiddleware } from "@/middleware-rate-limit"
import { csrfMiddleware } from "@/lib/csrf-middleware"
import { generateFingerprint, extractIP } from "@/lib/fingerprint"
import { getUserFromBlacklist, isFingerprintBanned, isIPBanned, saveUserFingerprint, saveUserIP } from "@/lib/database"
import { isUserBannedInMemory, isUserBannedOnDiscord } from "@/lib/roles"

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
  
  // Gérer les routes API et statiques (ne pas vérifier le ban sur ces routes)
  if (req.nextUrl.pathname === '/blocked' || 
      req.nextUrl.pathname.startsWith('/api')) {
    const response = NextResponse.next()
    response.headers.set('x-url', req.url)
    return response
  }

  // ===== VÉRIFICATION BAN DIRECTE (sans appel fetch) =====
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

    // PRIORITÉ 1 : Vérifier le fingerprint (fonctionne même sans session)
    console.log('🔍 [MIDDLEWARE] Checking fingerprint:', fingerprint.substring(0, 8) + '...');
    const isFingerprintBlocked = await isFingerprintBanned(fingerprint);
    console.log('🔍 [MIDDLEWARE] Fingerprint check result:', { 
      fingerprint: fingerprint.substring(0, 8) + '...', 
      banned: isFingerprintBlocked 
    });
    if (isFingerprintBlocked) {
      console.log('🚫 [MIDDLEWARE] BLOCKED by fingerprint:', fingerprint.substring(0, 8) + '...');
      return NextResponse.redirect(new URL('/blocked', req.url));
    }

    // PRIORITÉ 2 : Vérifier l'IP (fonctionne même sans session)
    if (ip !== 'unknown') {
      console.log('🔍 [MIDDLEWARE] Checking IP:', ip);
      const isIPBlocked = await isIPBanned(ip);
      console.log('🔍 [MIDDLEWARE] IP check result:', { ip, banned: isIPBlocked });
      if (isIPBlocked) {
        console.log('🚫 [MIDDLEWARE] BLOCKED by IP:', ip);
        return NextResponse.redirect(new URL('/blocked', req.url));
      }
    } else {
      console.log('⚠️ [MIDDLEWARE] IP is unknown, skipping IP check');
    }

    // PRIORITÉ 3 : Vérifier l'utilisateur connecté (Discord ID, blacklist DB)
    if (req.auth?.user?.id) {
      const userId = req.auth.user.id;
      
      // Sauvegarder le fingerprint/IP de l'utilisateur pour tracking (pour ban futur)
      try {
        await saveUserFingerprint(userId, fingerprint);
        await saveUserIP(userId, ip);
      } catch (error) {
        // Ignorer les erreurs silencieusement
        console.error('⚠️ [MIDDLEWARE] Error saving fingerprint/IP:', error);
      }

      // Vérification ultra-rapide en mémoire
      if (isUserBannedInMemory(userId)) {
        console.log('🚫 [MIDDLEWARE] BLOCKED by memory cache:', userId);
        return NextResponse.redirect(new URL('/blocked', req.url));
      }

      // Vérifier la blacklist en base de données
      const isBlacklisted = await getUserFromBlacklist(userId);
      if (isBlacklisted) {
        console.log('🚫 [MIDDLEWARE] BLOCKED by database blacklist:', userId);
        return NextResponse.redirect(new URL('/blocked', req.url));
      }

      // Vérifier le ban Discord
      const isBannedOnDiscord = await isUserBannedOnDiscord(userId);
      if (isBannedOnDiscord) {
        console.log('🚫 [MIDDLEWARE] BLOCKED by Discord ban:', userId);
        // Ajouter à la blacklist automatiquement (avec fingerprint et IP)
        try {
          const { addUserToBlacklist } = await import('@/lib/database');
          await addUserToBlacklist(
            userId,
            "User is banned on the main Discord guild",
            "discord-ban-check",
            fingerprint,
            ip
          );
        } catch (error) {
          // Si l'ajout échoue, bloquer quand même l'accès
          console.error('⚠️ [MIDDLEWARE] Failed to add Discord banned user to blacklist:', error);
        }
        return NextResponse.redirect(new URL('/blocked', req.url));
      }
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
