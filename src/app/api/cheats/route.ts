import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';

// Cache simple en mémoire (en production, utiliser Redis)
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

interface CheatsQueryParams {
  game?: string;
  search?: string;
  category?: string;
  platform?: string;
  vip?: string;
  page?: number;
  limit?: number;
  sort?: 'name' | 'id' | 'game_id' | 'mode' | 'platform' | 'vip';
  order?: 'asc' | 'desc';
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const { searchParams } = url;
    
    // Parse des paramètres de requête
    const gameParam = searchParams.get('game');
    const params: CheatsQueryParams = {
      game: gameParam ? decodeURIComponent(gameParam) : undefined,
      search: searchParams.get('search') || undefined,
      category: searchParams.get('category') || undefined,
      platform: searchParams.get('platform') || undefined,
      vip: searchParams.get('vip') || undefined,
      page: parseInt(searchParams.get('page') || '1'),
      limit: Math.min(parseInt(searchParams.get('limit') || '20'), 100), // Max 100
      sort: (searchParams.get('sort') as any) || 'id',
      order: (searchParams.get('order') as any) || 'desc'
    };

    // Validation des paramètres
    if (params.page! < 1) params.page = 1;
    if (params.limit! < 1) params.limit = 20;
    if (!['name', 'id', 'game_id', 'mode', 'platform', 'vip'].includes(params.sort!)) {
      params.sort = 'id';
    }
    if (!['asc', 'desc'].includes(params.order!)) {
      params.order = 'desc';
    }

    // Génération de la clé de cache
    const cacheKey = `cheats:${JSON.stringify(params)}`;
    
    // Vérification du cache
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return NextResponse.json({
        ...cached.data,
        cached: true
      });
    }
    
    // Utiliser Supabase pour récupérer les cheats
    const supabase = getSupabaseClient();
    
    // Si un game (titre) est fourni, récupérer d'abord le game par son title pour obtenir son ID
    let gameId: string | null = null;
    if (params.game) {
      // Rechercher le game par titre (insensible à la casse)
      const { data: gameData, error: gameError } = await supabase
        .from('game')
        .select('id, title')
        .eq('displayed', true)
        .ilike('title', params.game)
        .maybeSingle();
      
      if (gameError) {
        return NextResponse.json(
          { error: `Game "${params.game}" not found` },
          { status: 404 }
        );
      }
      
      if (!gameData || !gameData.id) {
        return NextResponse.json(
          { error: `Game "${params.game}" not found` },
          { status: 404 }
        );
      }
      
      gameId = gameData.id;
    }
    
    let query = supabase
      .from('cheat')
      .select('*', { count: 'exact' });

    // Appliquer les filtres
    if (gameId) {
      query = query.eq('game_id', gameId);
    }

    if (params.search) {
      // Sanitizer le terme de recherche pour éviter les injections
      const sanitizedSearch = params.search.trim().substring(0, 100).replace(/[%_]/g, '');
      if (sanitizedSearch.length > 0) {
        query = query.or(`name.ilike.%${sanitizedSearch}%,mode.ilike.%${sanitizedSearch}%`);
      }
    }

    if (params.category) {
      query = query.eq('mode', params.category);
    }

    if (params.platform) {
      query = query.eq('platform', params.platform);
    }

    if (params.vip !== undefined) {
      query = query.eq('vip', params.vip === 'true');
    }

    // Tri - Utiliser une whitelist stricte
    const allowedSortFields: Record<string, string> = {
      'name': 'name',
      'id': 'id',
      'game_id': 'game_id',
      'mode': 'mode',
      'platform': 'platform',
      'vip': 'vip'
    };
    
    const sortField = allowedSortFields[params.sort!] || 'id';
    const sortOrder = params.order === 'asc' ? true : false;
    query = query.order(sortField, { ascending: sortOrder });

    // Pagination
    const offset = (params.page! - 1) * params.limit!;
    query = query.range(offset, offset + params.limit! - 1);

    // Exécuter la requête
    const { data: cheats, error, count } = await query;

    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch cheats' },
        { status: 500 }
      );
    }

    const total = count || 0;

    // Calcul des métadonnées de pagination
    const totalPages = Math.ceil(total / params.limit!);
    const hasNextPage = params.page! < totalPages;
    const hasPrevPage = params.page! > 1;

    // Données de réponse
    const responseData = {
      cheats,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages,
        hasNextPage,
        hasPrevPage
      },
      filters: {
        game: params.game,
        game_id: gameId,
        search: params.search,
        category: params.category,
        platform: params.platform,
        vip: params.vip
      },
      sort: {
        field: params.sort,
        order: params.order
      },
      cached: false
    };

    // Mise en cache
    cache.set(cacheKey, {
      data: responseData,
      timestamp: Date.now()
    });

    // Nettoyage du cache (garde seulement les 100 entrées les plus récentes)
    if (cache.size > 100) {
      const entries = Array.from(cache.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      cache.clear();
      entries.slice(0, 100).forEach(([key, value]) => cache.set(key, value));
    }

    const response = NextResponse.json(responseData);
    response.headers.set("Cache-Control", "public, s-maxage=120, stale-while-revalidate=300");
    return response;

  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch cheats' },
      { status: 500 }
    );
  }
}
