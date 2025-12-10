import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';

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
  sort?: 'name' | 'id' | 'call_of_duty' | 'mode' | 'platform' | 'vip';
  order?: 'asc' | 'desc';
}

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse des paramètres de requête
    const params: CheatsQueryParams = {
      game: searchParams.get('game') || undefined,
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
    if (!['name', 'id', 'call_of_duty', 'mode', 'platform', 'vip'].includes(params.sort!)) {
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
      console.log(`Cache hit for cheats: ${Date.now() - startTime}ms`);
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
    if (params.game) {
      whereConditions.push('call_of_duty = ?');
      queryParams.push(params.game);
    }

    if (params.search) {
      whereConditions.push('(name LIKE ? OR mode LIKE ?)');
      const searchTerm = `%${params.search}%`;
      queryParams.push(searchTerm, searchTerm);
    }

    if (params.category) {
      whereConditions.push('mode = ?');
      queryParams.push(params.category);
    }

    if (params.platform) {
      whereConditions.push('platform = ?');
      queryParams.push(params.platform);
    }

    if (params.vip !== undefined) {
      whereConditions.push('vip = ?');
      queryParams.push(params.vip === 'true' ? 1 : 0);
    }

    // Requête de comptage pour la pagination
    let countSql = 'SELECT COUNT(*) as total FROM cheats';
    if (whereConditions.length > 0) {
      countSql += ' WHERE ' + whereConditions.join(' AND ');
    }

    const [countResult] = await db.execute(countSql, queryParams) as [any[], any];
    const total = countResult[0]?.total || 0;

    // Requête principale avec pagination
    let mainSql = `
      SELECT 
        id, name, mode, extension, platform, call_of_duty, 
        crack, client, vip, link, statut
      FROM cheats
    `;

    if (whereConditions.length > 0) {
      mainSql += ' WHERE ' + whereConditions.join(' AND ');
    }

    // Tri - Utiliser une whitelist stricte pour éviter SQL injection
    const allowedSortFields: Record<string, string> = {
      'name': 'name',
      'id': 'id',
      'call_of_duty': 'call_of_duty',
      'mode': 'mode',
      'platform': 'platform',
      'vip': 'vip'
    };
    const allowedOrders: Record<string, string> = {
      'asc': 'ASC',
      'desc': 'DESC'
    };
    
    const sortField = allowedSortFields[params.sort!] || 'id';
    const sortOrder = allowedOrders[params.order!] || 'DESC';
    mainSql += ` ORDER BY ${sortField} ${sortOrder}`;

    // Pagination
    const offset = (params.page! - 1) * params.limit!;
    mainSql += ' LIMIT ? OFFSET ?';
    queryParams.push(params.limit, offset);

    const [cheats] = await db.execute(mainSql, queryParams) as [any[], any];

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
        search: params.search,
        category: params.category,
        platform: params.platform,
        vip: params.vip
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

    // Nettoyage du cache (garde seulement les 100 entrées les plus récentes)
    if (cache.size > 100) {
      const entries = Array.from(cache.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      cache.clear();
      entries.slice(0, 100).forEach(([key, value]) => cache.set(key, value));
    }

    console.log(`Cheats query completed: ${responseData.responseTime}ms`);
    return NextResponse.json(responseData);

  } catch (error) {
    console.error('Error fetching cheats:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch cheats',
        responseTime: Date.now() - startTime
      },
      { status: 500 }
    );
  }
}
