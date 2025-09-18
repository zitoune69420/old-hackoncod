import { auth } from "@/auth"
import { NextResponse } from "next/server"

export default auth((req) => {
  // Add any middleware logic here if needed
  const response = NextResponse.next()
  
  // Pass the URL to the headers so components can access search params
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