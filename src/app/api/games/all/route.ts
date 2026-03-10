import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { validateNumericParam, addSecurityHeaders, checkRateLimit } from '@/lib/security-utils';

// Cache simple en mémoire
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    // Vérifier que l'utilisateur est authentifié et a accès VIP/Admin
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Vérifier les rôles VIP/Admin/Partner
    const [isAdmin, isVip, isPartner] = await Promise.all([
      hasRole('1182229673405599744'), // Admin
      hasRole('1410028698136084571'), // VIP
      hasRole('1315002620036775957')  // Partner
    ]);

    if (!isAdmin && !isVip && !isPartner) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Rate limiting
    const rateLimit = checkRateLimit(session.user.id, 100, 15 * 60 * 1000);
    if (!rateLimit.allowed) {
      const response = NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
      response.headers.set('Retry-After', String(Math.ceil((rateLimit.resetTime - Date.now()) / 1000)));
      return addSecurityHeaders(response);
    }

    const url = new URL(request.url);
    const { searchParams } = url;
    const limit = validateNumericParam(searchParams.get('limit'), 1000, 1, 1000);

    // Clé de cache
    const cacheKey = `games:all:${limit}`;
    
    // Vérification du cache
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return NextResponse.json({
        ...cached.data,
        cached: true
      });
    }

    const supabase = getSupabaseClient();
    
    // Récupérer TOUS les jeux (sans filtre displayed)
    const query = supabase
      .from('game')
      .select('id, title')
      .order('title', { ascending: true })
      .limit(limit);

    const { data: games, error } = await query;

    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch games' },
        { status: 500 }
      );
    }

    const responseData = {
      games: games || [],
      cached: false
    };

    // Mise en cache
    cache.set(cacheKey, {
      data: responseData,
      timestamp: Date.now()
    });

    // Nettoyage du cache
    if (cache.size > 50) {
      const entries = Array.from(cache.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      cache.clear();
      entries.slice(0, 50).forEach(([key, value]) => cache.set(key, value));
    }

    const response = NextResponse.json(responseData);
    response.headers.set("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return addSecurityHeaders(response);

  } catch (error) {
    const response = NextResponse.json(
      { error: 'Failed to fetch games' },
      { status: 500 }
    );
    return addSecurityHeaders(response);
  }
}

