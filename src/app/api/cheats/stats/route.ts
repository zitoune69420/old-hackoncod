import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';

const ADMIN_ROLE_ID = '1182229673405599744';

// Cache pour les stats (TTL plus court car les stats changent plus souvent)
const statsCache = new Map<string, { data: any; timestamp: number }>();
const STATS_CACHE_TTL = 2 * 60 * 1000; // 2 minutes

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    // Authentification requise
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    // Seuls les admins peuvent voir les stats détaillées
    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }
    const { searchParams } = new URL(request.url);
    const gameTitle = searchParams.get('game');
    
    // Clé de cache
    const cacheKey = `cheats:stats:${gameTitle || 'all'}`;
    
    // Vérification du cache
    const cached = statsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < STATS_CACHE_TTL) {
      return NextResponse.json({
        ...cached.data,
        cached: true
      });
    }

    const supabase = getSupabaseClient();
    let gameId: string | null = null;

    // Si un game est fourni, récupérer son ID
    if (gameTitle) {
      const { data: gameData } = await supabase
        .from('game')
        .select('id')
        .ilike('title', gameTitle)
        .maybeSingle();
      
      if (gameData) {
        gameId = gameData.id;
      }
    }

    // Requêtes en parallèle pour les stats
    let totalQuery = supabase.from('cheat').select('*', { count: 'exact', head: true });
    let byGameQuery = supabase.from('cheat').select('game_id, vip');
    let byCategoryQuery = supabase.from('cheat').select('mode');
    let byPlatformQuery = supabase.from('cheat').select('platform');
    let recentQuery = supabase.from('cheat').select('created_at');

    if (gameId) {
      totalQuery = totalQuery.eq('game_id', gameId);
      byGameQuery = byGameQuery.eq('game_id', gameId);
      byCategoryQuery = byCategoryQuery.eq('game_id', gameId);
      byPlatformQuery = byPlatformQuery.eq('game_id', gameId);
      recentQuery = recentQuery.eq('game_id', gameId);
    }

    const [totalResult, byGameResult, byCategoryResult, byPlatformResult, recentResult] = await Promise.all([
      totalQuery,
      byGameQuery,
      byCategoryQuery,
      byPlatformQuery,
      recentQuery
    ]);

    const total = totalResult.count || 0;

    // Traiter les résultats par jeu
    const gameCounts = new Map<string, { count: number; vipCount: number }>();
    (byGameResult.data || []).forEach((cheat: any) => {
      const gid = cheat.game_id || 'unknown';
      if (!gameCounts.has(gid)) {
        gameCounts.set(gid, { count: 0, vipCount: 0 });
      }
      const stats = gameCounts.get(gid)!;
      stats.count++;
      if (cheat.vip) stats.vipCount++;
    });

    // Récupérer les titres des jeux
    const gameIds = Array.from(gameCounts.keys()).filter(id => id !== 'unknown');
    const { data: gamesData } = await supabase
      .from('game')
      .select('id, title')
      .in('id', gameIds);

    const gameMap = new Map((gamesData || []).map((g: any) => [g.id, g.title]));
    const byGame = Array.from(gameCounts.entries()).map(([gameId, stats]) => ({
      game: gameMap.get(gameId) || gameId,
      count: stats.count,
      vip_count: stats.vipCount
    })).sort((a, b) => b.count - a.count);

    // Traiter les résultats par catégorie
    const categoryCounts = new Map<string, number>();
    (byCategoryResult.data || []).forEach((cheat: any) => {
      const mode = cheat.mode || 'unknown';
      categoryCounts.set(mode, (categoryCounts.get(mode) || 0) + 1);
    });
    const byCategory = Array.from(categoryCounts.entries()).map(([category, count]) => ({
      category,
      count
    })).sort((a, b) => b.count - a.count);

    // Traiter les résultats par plateforme
    const platformCounts = new Map<string, number>();
    (byPlatformResult.data || []).forEach((cheat: any) => {
      const platform = cheat.platform || 'unknown';
      platformCounts.set(platform, (platformCounts.get(platform) || 0) + 1);
    });
    const byPlatform = Array.from(platformCounts.entries()).map(([platform, count]) => ({
      platform,
      count
    })).sort((a, b) => b.count - a.count);

    // Cheats récents (7 derniers jours)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentCount = (recentResult.data || []).filter((cheat: any) => {
      if (!cheat.created_at) return false;
      return new Date(cheat.created_at) >= sevenDaysAgo;
    }).length;

    // Calcul des stats VIP
    const vipStats = byGame.reduce((acc, item) => {
      acc.total += item.vip_count || 0;
      acc.percentage = total > 0 ? (acc.total / total) * 100 : 0;
      return acc;
    }, { total: 0, percentage: 0 });

    // Génération des données récentes
    const last7Days = [
      {
        period: 'recent',
        count: recentCount,
        label: 'Récent'
      }
    ];

    const statsData = {
      total,
      vip: vipStats,
      distribution: {
        byGame: byGame.map((item: any) => ({
          game: item.game,
          count: item.count,
          vipCount: item.vip_count || 0,
          percentage: total > 0 ? (item.count / total) * 100 : 0
        })),
        byCategory: byCategory.map((item: any) => ({
          category: item.category,
          count: item.count,
          percentage: total > 0 ? (item.count / total) * 100 : 0
        })),
        byPlatform: byPlatform.map((item: any) => ({
          platform: item.platform,
          count: item.count,
          percentage: total > 0 ? (item.count / total) * 100 : 0
        }))
      },
      recent: {
        last7Days,
        totalRecent: recentCount
      },
      cached: false
    };

    // Mise en cache
    statsCache.set(cacheKey, {
      data: statsData,
      timestamp: Date.now()
    });

    // Nettoyage du cache stats (garde seulement les 50 entrées)
    if (statsCache.size > 50) {
      const entries = Array.from(statsCache.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      statsCache.clear();
      entries.slice(0, 50).forEach(([key, value]) => statsCache.set(key, value));
    }

    return NextResponse.json(statsData);

  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch cheats stats' },
      { status: 500 }
    );
  }
}
