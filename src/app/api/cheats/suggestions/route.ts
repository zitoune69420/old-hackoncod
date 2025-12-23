import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { auth } from '@/auth';

// Cache pour les suggestions (TTL plus long car les suggestions changent peu)
const suggestionsCache = new Map<string, { data: any; timestamp: number }>();
const SUGGESTIONS_CACHE_TTL = 10 * 60 * 1000; // 10 minutes

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    // Authentification requise
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const typeParam = searchParams.get('type') || 'all';
    const limitParam = searchParams.get('limit');

    // Validation et sanitization
    if (!query || query.trim().length < 2) {
      return NextResponse.json({
        suggestions: []
      });
    }

    // Limiter la longueur de la requête et supprimer les caractères dangereux
    const sanitizedQuery = query.trim().substring(0, 100).replace(/[%_]/g, '');
    
    // Validation du type
    const allowedTypes = ['all', 'names', 'games', 'categories'];
    const type = allowedTypes.includes(typeParam) ? typeParam : 'all';
    
    // Validation du limit
    let limit = 10;
    if (limitParam) {
      const parsedLimit = parseInt(limitParam, 10);
      if (!isNaN(parsedLimit) && parsedLimit > 0 && parsedLimit <= 20) {
        limit = parsedLimit;
      }
    }

    // Clé de cache
    const cacheKey = `cheats:suggestions:${type}:${sanitizedQuery}:${limit}`;
    
    // Vérification du cache
    const cached = suggestionsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < SUGGESTIONS_CACHE_TTL) {
      return NextResponse.json({
        ...cached.data,
        cached: true
      });
    }

    const supabase = getSupabaseClient();
    const suggestions: any[] = [];

    // Suggestions de noms de cheats
    if (type === 'all' || type === 'names') {
      const { data: cheatsData } = await supabase
        .from('cheat')
        .select('name, game_id')
        .ilike('name', `%${sanitizedQuery}%`)
        .limit(Math.ceil(limit / 2));

      if (cheatsData) {
        // Récupérer les titres des jeux
        const gameIds = [...new Set(cheatsData.map((c: any) => c.game_id).filter(Boolean))];
        const gameMap = new Map<string, string>();
        
        if (gameIds.length > 0) {
          const { data: gamesData } = await supabase
            .from('game')
            .select('id, title')
            .in('id', gameIds);
          
          (gamesData || []).forEach((g: any) => {
            gameMap.set(g.id, g.title);
          });
        }

        suggestions.push(...cheatsData.map((item: any) => ({
          type: 'name',
          value: item.name,
          game: item.game_id ? gameMap.get(item.game_id) || item.game_id : 'Unknown',
          label: `${item.name} (${item.game_id ? gameMap.get(item.game_id) || item.game_id : 'Unknown'})`
        })));
      }
    }

    // Suggestions de jeux
    if (type === 'all' || type === 'games') {
      // Récupérer les jeux qui ont des cheats
      const { data: cheatsData } = await supabase
        .from('cheat')
        .select('game_id')
        .not('game_id', 'is', null);

      const gameIds = [...new Set((cheatsData || []).map((c: any) => c.game_id))];
      
      if (gameIds.length > 0) {
        const { data: gamesData } = await supabase
          .from('game')
          .select('id, title')
          .in('id', gameIds)
          .ilike('title', `%${sanitizedQuery}%`)
          .limit(Math.ceil(limit / 3));

        // Compter les cheats par jeu
        const cheatCounts = new Map<string, number>();
        (cheatsData || []).forEach((c: any) => {
          cheatCounts.set(c.game_id, (cheatCounts.get(c.game_id) || 0) + 1);
        });

        suggestions.push(...(gamesData || []).map((item: any) => ({
          type: 'game',
          value: item.title,
          count: cheatCounts.get(item.id) || 0,
          label: `${item.title} (${cheatCounts.get(item.id) || 0} cheats)`
        })));
      }
    }

    // Suggestions de catégories
    if (type === 'all' || type === 'categories') {
      const { data: cheatsData } = await supabase
        .from('cheat')
        .select('mode')
        .ilike('mode', `%${sanitizedQuery}%`)
        .not('mode', 'is', null);

      // Compter les occurrences de chaque mode
      const categoryCounts = new Map<string, number>();
      (cheatsData || []).forEach((c: any) => {
        if (c.mode) {
          categoryCounts.set(c.mode, (categoryCounts.get(c.mode) || 0) + 1);
        }
      });

      suggestions.push(...Array.from(categoryCounts.entries()).map(([category, count]) => ({
        type: 'category',
        value: category,
        count,
        label: `${category} (${count} cheats)`
      })).slice(0, Math.ceil(limit / 3)));
    }

    // Trier les suggestions par pertinence
    suggestions.sort((a, b) => {
      const aStartsWith = a.value.toLowerCase().startsWith(sanitizedQuery.toLowerCase());
      const bStartsWith = b.value.toLowerCase().startsWith(sanitizedQuery.toLowerCase());
      
      if (aStartsWith && !bStartsWith) return -1;
      if (!aStartsWith && bStartsWith) return 1;
      
      return a.value.localeCompare(b.value);
    });

    // Limiter le nombre de suggestions
    const limitedSuggestions = suggestions.slice(0, limit);

    const responseData = {
      suggestions: limitedSuggestions,
      query: sanitizedQuery,
      type,
      total: limitedSuggestions.length,
      cached: false
    };

    // Mise en cache
    suggestionsCache.set(cacheKey, {
      data: responseData,
      timestamp: Date.now()
    });

    // Nettoyage du cache suggestions (garde seulement les 200 entrées)
    if (suggestionsCache.size > 200) {
      const entries = Array.from(suggestionsCache.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      suggestionsCache.clear();
      entries.slice(0, 200).forEach(([key, value]) => suggestionsCache.set(key, value));
    }

    return NextResponse.json(responseData);

  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch suggestions' },
      { status: 500 }
    );
  }
}
