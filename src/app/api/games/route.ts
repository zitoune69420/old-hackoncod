import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';

// Cache simple en mémoire
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes (games changent moins souvent)

interface GamesQueryParams {
  search?: string;
  page?: number;
  limit?: number;
  sort?: 'title' | 'id' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const { searchParams } = url;
    
    
    // Parse des paramètres de requête
    const params: GamesQueryParams = {
      search: searchParams.get('search') || undefined,
      page: parseInt(searchParams.get('page') || '1'),
      limit: Math.min(parseInt(searchParams.get('limit') || '20'), 100),
      sort: (searchParams.get('sort') as any) || 'title',
      order: (searchParams.get('order') as any) || 'asc'
    };

    // Validation des paramètres
    if (params.page! < 1) params.page = 1;
    if (params.limit! < 1) params.limit = 20;
    if (!['title', 'id', 'created_at', 'updated_at'].includes(params.sort!)) {
      params.sort = 'title';
    }
    if (!['asc', 'desc'].includes(params.order!)) {
      params.order = 'asc';
    }

    // Génération de la clé de cache
    const cacheKey = `games:${JSON.stringify(params)}`;
    
    // Vérification du cache
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return NextResponse.json({
        ...cached.data,
        cached: true
      });
    }
    
    if (cached) {
    } else {
    }

    const supabase = getSupabaseClient();
    // Ne pas logger la présence des clés secrètes (sécurité)
    
    let query = supabase
      .from('game')
      .select('*', { count: 'exact' })
      // Ne retourner que les jeux affichés
      .eq('displayed', true);

    // Appliquer les filtres
    if (params.search) {
      // Sanitizer le terme de recherche pour éviter les injections
      const sanitizedSearch = params.search.trim().substring(0, 100).replace(/[%_]/g, '');
      if (sanitizedSearch.length > 0) {
        const searchTerm = `%${sanitizedSearch}%`;
        query = query.or(`title.ilike.${searchTerm},description.ilike.${searchTerm}`);
      }
    }

    // Tri
    const allowedSortFields: Record<string, string> = {
      'title': 'title',
      'id': 'id',
      'created_at': 'created_at',
      'updated_at': 'updated_at'
    };
    
    const sortField = allowedSortFields[params.sort!] || 'title';
    const sortOrder = params.order === 'asc' ? true : false;
    query = query.order(sortField, { ascending: sortOrder });

    // Pagination
    const offset = (params.page! - 1) * params.limit!;
    query = query.range(offset, offset + params.limit! - 1);

    // Exécuter la requête
    const startTime = Date.now();
    const { data: games, error, count } = await query;
    const endTime = Date.now();
    const duration = endTime - startTime;

    if (error) {
      // Ne pas logger les détails complets en production
      return NextResponse.json(
        { error: 'Failed to fetch games' },
        { status: 500 }
      );
    }

    const total = count || 0;
    
    if (games && games.length > 0) {
      // Games loaded successfully
    }

    // Calcul des métadonnées de pagination
    const totalPages = Math.ceil(total / params.limit!);
    const hasNextPage = params.page! < totalPages;
    const hasPrevPage = params.page! > 1;

    // Données de réponse
    const responseData = {
      games,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages,
        hasNextPage,
        hasPrevPage
      },
      filters: {
        search: params.search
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

    // Nettoyage du cache
    if (cache.size > 50) {
      const entries = Array.from(cache.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      cache.clear();
      entries.slice(0, 50).forEach(([key, value]) => cache.set(key, value));
    }

    const response = NextResponse.json(responseData);
    response.headers.set("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return response;

  } catch (error) {
    // Ne pas logger la stack trace en production
    return NextResponse.json(
      { error: 'Failed to fetch games' },
      { status: 500 }
    );
  }
}
