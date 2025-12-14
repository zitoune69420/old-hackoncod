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
  sort?: 'name' | 'id' | 'call_of_duty' | 'mode' | 'platform' | 'vip';
  order?: 'asc' | 'desc';
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const { searchParams } = url;
    
    // Log de l'URL complète
    console.log('🌐 [API Cheats] URL complète:', request.url);
    console.log('🔗 [API Cheats] Méthode:', request.method);
    console.log('📍 [API Cheats] Pathname:', url.pathname);
    console.log('🔍 [API Cheats] Query string:', url.search);
    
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

    console.log('🔍 [API Cheats] Paramètres parsés:', JSON.stringify(params, null, 2));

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
    console.log('🗝️ [API Cheats] Clé de cache:', cacheKey);
    console.log('💾 [API Cheats] Taille du cache actuel:', cache.size);
    
    // Vérification du cache
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      const cacheAge = Date.now() - cached.timestamp;
      console.log('✅ [API Cheats] Données récupérées depuis le cache');
      console.log(`⏰ [API Cheats] Âge du cache: ${Math.round(cacheAge / 1000)}s (TTL: ${CACHE_TTL / 1000}s)`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      return NextResponse.json({
        ...cached.data,
        cached: true
      });
    }
    
    if (cached) {
      console.log('⏰ [API Cheats] Cache expiré, récupération depuis Supabase');
    } else {
      console.log('🆕 [API Cheats] Pas de cache, récupération depuis Supabase');
    }

    console.log('📡 [API Cheats] Récupération depuis Supabase...');
    // Utiliser Supabase pour récupérer les cheats
    const supabase = getSupabaseClient();
    console.log('🔌 [API Cheats] Client Supabase créé');
    // Ne pas logger la présence des clés secrètes (sécurité)
    console.log('🔌 [API Cheats] Client Supabase initialisé');
    
    console.log('📋 [API Cheats] Initialisation de la requête Supabase sur la table "cheats"');
    let query = supabase
      .from('cheats')
      .select('*', { count: 'exact' });

    // Appliquer les filtres
    if (params.game) {
      console.log(`🎮 [API Cheats] Filtre game: ${params.game}`);
      query = query.eq('call_of_duty', params.game);
    }

    if (params.search) {
      console.log(`🔎 [API Cheats] Filtre search: ${params.search}`);
      // Recherche sur plusieurs colonnes avec OR
      const searchTerm = `%${params.search}%`;
      query = query.or(`name.ilike.${searchTerm},mode.ilike.${searchTerm}`);
    }

    if (params.category) {
      console.log(`📁 [API Cheats] Filtre category: ${params.category}`);
      query = query.eq('mode', params.category);
    }

    if (params.platform) {
      console.log(`💻 [API Cheats] Filtre platform: ${params.platform}`);
      query = query.eq('platform', params.platform);
    }

    if (params.vip !== undefined) {
      console.log(`⭐ [API Cheats] Filtre vip: ${params.vip}`);
      query = query.eq('vip', params.vip === 'true' ? 1 : 0);
    }

    // Tri - Utiliser une whitelist stricte
    const allowedSortFields: Record<string, string> = {
      'name': 'name',
      'id': 'id',
      'call_of_duty': 'call_of_duty',
      'mode': 'mode',
      'platform': 'platform',
      'vip': 'vip'
    };
    
    const sortField = allowedSortFields[params.sort!] || 'id';
    const sortOrder = params.order === 'asc' ? true : false;
    console.log(`📊 [API Cheats] Tri: ${sortField} ${params.order}`);
    query = query.order(sortField, { ascending: sortOrder });

    // Pagination
    const offset = (params.page! - 1) * params.limit!;
    console.log(`📄 [API Cheats] Pagination: page ${params.page}, limit ${params.limit}, offset ${offset}`);
    query = query.range(offset, offset + params.limit! - 1);

    // Exécuter la requête
    console.log('🚀 [API Cheats] Exécution de la requête Supabase...');
    const startTime = Date.now();
    const { data: cheats, error, count } = await query;
    const endTime = Date.now();
    const duration = endTime - startTime;
    console.log(`⏱️ [API Cheats] Requête exécutée en ${duration}ms`);

    if (error) {
      console.error('❌ [API Cheats] Erreur Supabase:', error.message || 'Unknown error');
      // Ne pas logger les détails complets en production
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ [API Cheats] Détails (dev only):', JSON.stringify(error, null, 2));
      }
      return NextResponse.json(
        { error: 'Failed to fetch cheats' },
        { status: 500 }
      );
    }

    const total = count || 0;
    console.log(`✅ [API Cheats] Requête réussie: ${cheats?.length || 0} cheats trouvés sur ${total} total`);
    console.log(`📊 [API Cheats] Statistiques: page ${params.page}/${Math.ceil(total / params.limit!)}, limit ${params.limit}`);
    
    if (cheats && cheats.length > 0) {
      console.log('📋 [API Cheats] Premier cheat (exemple):');
      console.log(JSON.stringify({
        id: cheats[0].id,
        name: cheats[0].name,
        call_of_duty: cheats[0].call_of_duty,
        mode: cheats[0].mode,
        extension: cheats[0].extension,
        platform: cheats[0].platform,
        vip: cheats[0].vip,
        link: cheats[0].link?.substring(0, 50) + '...' // Tronquer le lien pour ne pas polluer les logs
      }, null, 2));
    } else {
      console.log('⚠️ [API Cheats] Aucun cheat trouvé avec ces filtres');
    }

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
      cached: false
    };

    console.log('📦 [API Cheats] Données de réponse préparées:', {
      cheatsCount: cheats?.length || 0,
      total,
      pagination: responseData.pagination,
      filters: responseData.filters,
      sort: responseData.sort
    });

    // Mise en cache
    console.log('💾 [API Cheats] Mise en cache des données');
    cache.set(cacheKey, {
      data: responseData,
      timestamp: Date.now()
    });

    // Nettoyage du cache (garde seulement les 100 entrées les plus récentes)
    if (cache.size > 100) {
      console.log('🧹 [API Cheats] Nettoyage du cache (taille > 100)');
      const entries = Array.from(cache.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      cache.clear();
      entries.slice(0, 100).forEach(([key, value]) => cache.set(key, value));
    }

    console.log('✨ [API Cheats] Réponse envoyée avec succès');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    return NextResponse.json(responseData);

  } catch (error) {
    console.error('💥 [API Cheats] Erreur générale:', error instanceof Error ? error.message : 'Unknown error');
    // Ne pas logger la stack trace en production
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('💥 [API Cheats] Stack (dev only):', error.stack);
    }
    return NextResponse.json(
      { error: 'Failed to fetch cheats' },
      { status: 500 }
    );
  }
}
