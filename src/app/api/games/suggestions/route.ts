import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import { auth } from '@/auth';

// Cache pour les suggestions games
const suggestionsCache = new Map<string, { data: any; timestamp: number }>();
const SUGGESTIONS_CACHE_TTL = 15 * 60 * 1000; // 15 minutes (games changent rarement)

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
      console.log(`Cache hit for games suggestions: ${Date.now() - startTime}ms`);
      return NextResponse.json({
        ...cached.data,
        cached: true,
        responseTime: Date.now() - startTime
      });
    }

    // Suggestions de titres de games (sanitized query utilisé)
    const [titleResults] = await db.execute(`
      SELECT DISTINCT title, id
      FROM games 
      WHERE title LIKE ?
      ORDER BY 
        CASE 
          WHEN title LIKE ? THEN 1
          WHEN title LIKE ? THEN 2
          ELSE 3
        END,
        title
      LIMIT ?
    `, [
      `%${sanitizedQuery}%`,
      `${sanitizedQuery}%`,  // Commence par la requête
      `%${sanitizedQuery}%`, // Contient la requête
      limit
    ]) as [any[], any];

    const suggestions = titleResults.map(item => ({
      type: 'title',
      value: item.title,
      id: item.id,
      label: item.title
    }));

    // Trier les suggestions par pertinence
    suggestions.sort((a, b) => {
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
      responseTime: Date.now() - startTime,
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

    console.log(`Games suggestions query completed: ${responseData.responseTime}ms`);
    return NextResponse.json(responseData);

  } catch (error) {
    console.error('Error fetching games suggestions:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch games suggestions',
        responseTime: Date.now() - startTime
      },
      { status: 500 }
    );
  }
}
