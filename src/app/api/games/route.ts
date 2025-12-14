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
    
    console.log('🌐 [API Games] URL complète:', request.url);
    console.log('🔗 [API Games] Méthode:', request.method);
    console.log('📍 [API Games] Pathname:', url.pathname);
    console.log('🔍 [API Games] Query string:', url.search);
    
    // Parse des paramètres de requête
    const params: GamesQueryParams = {
      search: searchParams.get('search') || undefined,
      page: parseInt(searchParams.get('page') || '1'),
      limit: Math.min(parseInt(searchParams.get('limit') || '20'), 100),
      sort: (searchParams.get('sort') as any) || 'title',
      order: (searchParams.get('order') as any) || 'asc'
    };

    console.log('🔍 [API Games] Paramètres parsés:', JSON.stringify(params, null, 2));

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
    console.log('🗝️ [API Games] Clé de cache:', cacheKey);
    console.log('💾 [API Games] Taille du cache actuel:', cache.size);
    
    // Vérification du cache
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      const cacheAge = Date.now() - cached.timestamp;
      console.log('✅ [API Games] Données récupérées depuis le cache');
      console.log(`⏰ [API Games] Âge du cache: ${Math.round(cacheAge / 1000)}s (TTL: ${CACHE_TTL / 1000}s)`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      return NextResponse.json({
        ...cached.data,
        cached: true
      });
    }
    
    if (cached) {
      console.log('⏰ [API Games] Cache expiré, récupération depuis Supabase');
    } else {
      console.log('🆕 [API Games] Pas de cache, récupération depuis Supabase');
    }

    console.log('📡 [API Games] Récupération depuis Supabase...');
    const supabase = getSupabaseClient();
    console.log('🔌 [API Games] Client Supabase créé');
    // Ne pas logger la présence des clés secrètes (sécurité)
    console.log('🔌 [API Games] Client Supabase initialisé');
    
    console.log('📋 [API Games] Initialisation de la requête Supabase sur la table "games"');
    let query = supabase
      .from('games')
      .select('*', { count: 'exact' });

    // Appliquer les filtres
    if (params.search) {
      console.log(`🔎 [API Games] Filtre search: ${params.search}`);
      const searchTerm = `%${params.search}%`;
      query = query.or(`title.ilike.${searchTerm},description.ilike.${searchTerm}`);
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
    console.log(`📊 [API Games] Tri: ${sortField} ${params.order}`);
    query = query.order(sortField, { ascending: sortOrder });

    // Pagination
    const offset = (params.page! - 1) * params.limit!;
    console.log(`📄 [API Games] Pagination: page ${params.page}, limit ${params.limit}, offset ${offset}`);
    query = query.range(offset, offset + params.limit! - 1);

    // Exécuter la requête
    console.log('🚀 [API Games] Exécution de la requête Supabase...');
    const startTime = Date.now();
    const { data: games, error, count } = await query;
    const endTime = Date.now();
    const duration = endTime - startTime;
    console.log(`⏱️ [API Games] Requête exécutée en ${duration}ms`);

    if (error) {
      console.error('❌ [API Games] Erreur Supabase:', error.message || 'Unknown error');
      // Ne pas logger les détails complets en production
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ [API Games] Détails (dev only):', JSON.stringify(error, null, 2));
      }
      return NextResponse.json(
        { error: 'Failed to fetch games' },
        { status: 500 }
      );
    }

    const total = count || 0;
    console.log(`✅ [API Games] Requête réussie: ${games?.length || 0} games trouvés sur ${total} total`);
    console.log(`📊 [API Games] Statistiques: page ${params.page}/${Math.ceil(total / params.limit!)}, limit ${params.limit}`);
    
    if (games && games.length > 0) {
      console.log('📋 [API Games] Premier game (exemple):');
      console.log(JSON.stringify({
        id: games[0].id,
        title: games[0].title,
        description: games[0].description?.substring(0, 50) + '...',
        img: games[0].img,
        created_at: games[0].created_at
      }, null, 2));
    } else {
      console.log('⚠️ [API Games] Aucun game trouvé avec ces filtres');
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
    console.log('💾 [API Games] Mise en cache des données');
    cache.set(cacheKey, {
      data: responseData,
      timestamp: Date.now()
    });

    // Nettoyage du cache
    if (cache.size > 50) {
      console.log('🧹 [API Games] Nettoyage du cache (taille > 50)');
      const entries = Array.from(cache.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      cache.clear();
      entries.slice(0, 50).forEach(([key, value]) => cache.set(key, value));
    }

    console.log('✨ [API Games] Réponse envoyée avec succès');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    return NextResponse.json(responseData);

  } catch (error) {
    console.error('💥 [API Games] Erreur générale:', error instanceof Error ? error.message : 'Unknown error');
    // Ne pas logger la stack trace en production
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('💥 [API Games] Stack (dev only):', error.stack);
    }
    return NextResponse.json(
      { error: 'Failed to fetch games' },
      { status: 500 }
    );
  }
}
