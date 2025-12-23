import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { auth } from '@/auth';

// Cache pour les suggestions games
const suggestionsCache = new Map<string, { data: any; timestamp: number }>();
const SUGGESTIONS_CACHE_TTL = 15 * 60 * 1000; // 15 minutes (games changent rarement)

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    // Authentification requise
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const limitParam = searchParams.get('limit');
    
    // Validation et sanitization
    if (!query || query.trim().length < 2) {
      return NextResponse.json({
        suggestions: []
      });
    }

    // Limiter la longueur de la requête et supprimer les caractères dangereux
    const sanitizedQuery = query.trim().substring(0, 100).replace(/[%_]/g, '');
    
    // Validation du limit
    let limit = 10;
    if (limitParam) {
      const parsedLimit = parseInt(limitParam, 10);
      if (!isNaN(parsedLimit) && parsedLimit > 0 && parsedLimit <= 20) {
        limit = parsedLimit;
      }
    }

    // Clé de cache
    const cacheKey = `games:suggestions:${sanitizedQuery}:${limit}`;
    
    // Vérification du cache
    const cached = suggestionsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < SUGGESTIONS_CACHE_TTL) {
      return NextResponse.json({
        ...cached.data,
        cached: true
      });
    }

    // Suggestions de titres de games
    const supabase = getSupabaseClient();
    const { data: gamesData, error } = await supabase
      .from('game')
      .select('id, title')
      .eq('displayed', true)
      .ilike('title', `%${sanitizedQuery}%`)
      .order('title', { ascending: true })
      .limit(limit);

    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch games suggestions' },
        { status: 500 }
      );
    }

    // Trier les suggestions par pertinence (ceux qui commencent par la requête en premier)
    const suggestions = (gamesData || []).map(item => ({
      type: 'title',
      value: item.title,
      id: item.id,
      label: item.title
    })).sort((a, b) => {
      const aStartsWith = a.value.toLowerCase().startsWith(sanitizedQuery.toLowerCase());
      const bStartsWith = b.value.toLowerCase().startsWith(sanitizedQuery.toLowerCase());
      
      if (aStartsWith && !bStartsWith) return -1;
      if (!aStartsWith && bStartsWith) return 1;
      
      return a.value.localeCompare(b.value);
    });

    const responseData = {
      suggestions: suggestions.slice(0, limit),
      query: sanitizedQuery,
      total: suggestions.length,
      cached: false
    };

    // Mise en cache
    suggestionsCache.set(cacheKey, {
      data: responseData,
      timestamp: Date.now()
    });

    // Nettoyage du cache
    if (suggestionsCache.size > 100) {
      const entries = Array.from(suggestionsCache.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      suggestionsCache.clear();
      entries.slice(0, 100).forEach(([key, value]) => suggestionsCache.set(key, value));
    }

    return NextResponse.json(responseData);

  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch games suggestions' },
      { status: 500 }
    );
  }
}
