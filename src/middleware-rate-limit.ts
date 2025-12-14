import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getRateLimitConfig } from '@/lib/rate-limit';

/**
 * Middleware de rate limiting pour les routes API
 */
export function rateLimitMiddleware(request: NextRequest): NextResponse | null {
  // Appliquer uniquement aux routes API
  if (!request.nextUrl.pathname.startsWith('/api/')) {
    return null;
  }
  
  const config = getRateLimitConfig(request.nextUrl.pathname, request.method);
  const result = checkRateLimit(request, config);
  
  if (!result.allowed) {
    const response = NextResponse.json(
      { 
        error: result.error || 'Rate limit exceeded',
        retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000),
      },
      { status: 429 }
    );
    
    // Headers standard pour le rate limiting
    response.headers.set('X-RateLimit-Limit', config.maxRequests.toString());
    response.headers.set('X-RateLimit-Remaining', result.remaining.toString());
    response.headers.set('X-RateLimit-Reset', new Date(result.resetTime).toISOString());
    response.headers.set('Retry-After', Math.ceil((result.resetTime - Date.now()) / 1000).toString());
    
    return response;
  }
  
  // Ajouter les headers d'information même si la requête est autorisée
  const response = NextResponse.next();
  response.headers.set('X-RateLimit-Limit', config.maxRequests.toString());
  response.headers.set('X-RateLimit-Remaining', result.remaining.toString());
  response.headers.set('X-RateLimit-Reset', new Date(result.resetTime).toISOString());
  
  return response;
}

