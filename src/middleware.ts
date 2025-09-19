import { auth } from "@/auth"
import { NextResponse } from "next/server"

export default auth(async (req) => {
  if (req.nextUrl.pathname === '/blocked' || req.nextUrl.pathname.startsWith('/api')) {
    const response = NextResponse.next()
    response.headers.set('x-url', req.url)
    return response
  }

  // TEMPORAIREMENT DÉSACTIVÉ POUR LES TESTS EN PROD
  // if (req.auth?.user?.id) {
  //   try {
  //     // Utiliser l'API interne pour vérifier la blacklist
  //     const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  //     const checkUrl = new URL('/api/check-blacklist', baseUrl);
  //     checkUrl.searchParams.set('userId', req.auth.user.id);
      
  //     const response = await fetch(checkUrl.toString(), {
  //       method: 'GET',
  //       headers: {
  //         'Content-Type': 'application/json',
  //       },
  //     });

  //     if (response.ok) {
  //       const data = await response.json();
  //       if (data.isBlacklisted) {
  //         return NextResponse.redirect(new URL('/blocked', req.url))
  //       }
  //     }
  //   } catch (error) {
  //     console.error('Error checking blacklist:', error)
  //   }
  // }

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