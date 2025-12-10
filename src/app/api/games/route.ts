import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';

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
  const startTime = Date.now();
  
  try {
    const { searchParams } = new URL(request.url);
    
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
      console.log(`Cache hit for games: ${Date.now() - startTime}ms`);
      return NextResponse.json({
        ...cached.data,
        cached: true,
        responseTime: Date.now() - startTime
      });
    }

    // Construction de la requête SQL
    const whereConditions: string[] = [];
    const queryParams: any[] = [];

    // Filtres
    if (params.search) {
      whereConditions.push('(title LIKE ? OR description LIKE ?)');
      const searchTerm = `%${params.search}%`;
      queryParams.push(searchTerm, searchTerm);
    }

    // Requête de comptage pour la pagination
    let countSql = 'SELECT COUNT(*) as total FROM games';
    if (whereConditions.length > 0) {
      countSql += ' WHERE ' + whereConditions.join(' AND ');
    }

    const [countResult] = await db.execute(countSql, queryParams) as [any[], any];
    const total = countResult[0]?.total || 0;

    // Requête principale avec pagination
    let mainSql = `
      SELECT 
        id, title, description, img, steam_link, download_link, client_link,
        created_at, updated_at
      FROM games
    `;

    if (whereConditions.length > 0) {
      mainSql += ' WHERE ' + whereConditions.join(' AND ');
    }

    // Tri - Utiliser une whitelist stricte pour éviter SQL injection
    const allowedSortFields: Record<string, string> = {
      'title': 'title',
      'id': 'id',
      'created_at': 'created_at',
      'updated_at': 'updated_at'
    };
    const allowedOrders: Record<string, string> = {
      'asc': 'ASC',
      'desc': 'DESC'
    };
    
    const sortField = allowedSortFields[params.sort!] || 'title';
    const sortOrder = allowedOrders[params.order!] || 'ASC';
    mainSql += ` ORDER BY ${sortField} ${sortOrder}`;

    // Pagination
    const offset = (params.page! - 1) * params.limit!;
    mainSql += ' LIMIT ? OFFSET ?';
    queryParams.push(params.limit, offset);

    const [games] = await db.execute(mainSql, queryParams) as [any[], any];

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
      responseTime: Date.now() - startTime,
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

    console.log(`Games query completed: ${responseData.responseTime}ms`);
    return NextResponse.json(responseData);

  } catch (error) {
    console.error('Error fetching games:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch games',
        responseTime: Date.now() - startTime
      },
      { status: 500 }
    );
  }
}
