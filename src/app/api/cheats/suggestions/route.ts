import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import { auth } from '@/auth';

// Cache pour les suggestions (TTL plus long car les suggestions changent peu)
const suggestionsCache = new Map<string, { data: any; timestamp: number }>();
const SUGGESTIONS_CACHE_TTL = 10 * 60 * 1000; // 10 minutes

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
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
        suggestions: [],
        responseTime: Date.now() - startTime
      });
    }

    // Limiter la longueur de la requête
    const sanitizedQuery = query.trim().substring(0, 100);
    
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
      console.log(`Cache hit for suggestions: ${Date.now() - startTime}ms`);
      return NextResponse.json({
        ...cached.data,
        cached: true,
        responseTime: Date.now() - startTime
      });
    }

    const suggestions: any[] = [];

    // Suggestions de noms de cheats (sanitized query utilisé)
    if (type === 'all' || type === 'names') {
      const [nameResults] = await db.execute(`
        SELECT DISTINCT name, call_of_duty as game
        FROM cheats 
        WHERE name LIKE ?
        ORDER BY 
          CASE 
            WHEN name LIKE ? THEN 1
            WHEN name LIKE ? THEN 2
            ELSE 3
          END,
          name
        LIMIT ?
      `, [
        `%${sanitizedQuery}%`,
        `${sanitizedQuery}%`,  // Commence par la requête
        `%${sanitizedQuery}%`, // Contient la requête
        Math.ceil(limit / 2)
      ]) as [any[], any];

      suggestions.push(...nameResults.map(item => ({
        type: 'name',
        value: item.name,
        game: item.game,
        label: `${item.name} (${item.game})`
      })));
    }

    // Suggestions de jeux (sanitized query utilisé)
    if (type === 'all' || type === 'games') {
      const [gameResults] = await db.execute(`
        SELECT DISTINCT call_of_duty as game, COUNT(*) as count
        FROM cheats 
        WHERE call_of_duty LIKE ?
        GROUP BY call_of_duty
        ORDER BY 
          CASE 
            WHEN call_of_duty LIKE ? THEN 1
            WHEN call_of_duty LIKE ? THEN 2
            ELSE 3
          END,
          count DESC
        LIMIT ?
      `, [
        `%${sanitizedQuery}%`,
        `${sanitizedQuery}%`,
        `%${sanitizedQuery}%`,
        Math.ceil(limit / 3)
      ]) as [any[], any];

      suggestions.push(...gameResults.map(item => ({
        type: 'game',
        value: item.game,
        count: item.count,
        label: `${item.game} (${item.count} cheats)`
      })));
    }

    // Suggestions de catégories (sanitized query utilisé)
    if (type === 'all' || type === 'categories') {
      const [categoryResults] = await db.execute(`
        SELECT DISTINCT mode as category, COUNT(*) as count
        FROM cheats 
        WHERE mode LIKE ?
        GROUP BY mode
        ORDER BY 
          CASE 
            WHEN mode LIKE ? THEN 1
            WHEN mode LIKE ? THEN 2
            ELSE 3
          END,
          count DESC
        LIMIT ?
      `, [
        `%${sanitizedQuery}%`,
        `${sanitizedQuery}%`,
        `%${sanitizedQuery}%`,
        Math.ceil(limit / 3)
      ]) as [any[], any];

      suggestions.push(...categoryResults.map(item => ({
        type: 'category',
        value: item.category,
        count: item.count,
        label: `${item.category} (${item.count} cheats)`
      })));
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
      responseTime: Date.now() - startTime,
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

    console.log(`Suggestions query completed: ${responseData.responseTime}ms`);
    return NextResponse.json(responseData);

  } catch (error) {
    console.error('Error fetching suggestions:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch suggestions',
        responseTime: Date.now() - startTime
      },
      { status: 500 }
    );
  }
}
