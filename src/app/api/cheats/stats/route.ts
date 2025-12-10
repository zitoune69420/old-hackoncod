import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';

const ADMIN_ROLE_ID = '1182229673405599744';

// Cache pour les stats (TTL plus court car les stats changent plus souvent)
const statsCache = new Map<string, { data: any; timestamp: number }>();
const STATS_CACHE_TTL = 2 * 60 * 1000; // 2 minutes

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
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
    const game = searchParams.get('game');
    
    // Clé de cache
    const cacheKey = `cheats:stats:${game || 'all'}`;
    
    // Vérification du cache
    const cached = statsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < STATS_CACHE_TTL) {
      console.log(`Cache hit for cheats stats: ${Date.now() - startTime}ms`);
      return NextResponse.json({
        ...cached.data,
        cached: true,
        responseTime: Date.now() - startTime
      });
    }

    // Requêtes en parallèle pour les stats
    const [totalResult, byGameResult, byCategoryResult, byPlatformResult, recentResult] = await Promise.all([
      // Total des cheats
      db.execute(`
        SELECT COUNT(*) as total 
        FROM cheats 
        ${game ? 'WHERE call_of_duty = ?' : ''}
      `, game ? [game] : []) as Promise<[any[], any]>,
      
      // Répartition par jeu
      db.execute(`
        SELECT 
          call_of_duty as game, 
          COUNT(*) as count,
          COUNT(CASE WHEN vip = 1 THEN 1 END) as vip_count
        FROM cheats 
        GROUP BY call_of_duty 
        ORDER BY count DESC
      `) as Promise<[any[], any]>,
      
      // Répartition par catégorie
      db.execute(`
        SELECT 
          mode as category, 
          COUNT(*) as count
        FROM cheats 
        ${game ? 'WHERE call_of_duty = ?' : ''}
        GROUP BY mode 
        ORDER BY count DESC
      `, game ? [game] : []) as Promise<[any[], any]>,
      
      // Répartition par plateforme
      db.execute(`
        SELECT 
          platform, 
          COUNT(*) as count
        FROM cheats 
        ${game ? 'WHERE call_of_duty = ?' : ''}
        GROUP BY platform 
        ORDER BY count DESC
      `, game ? [game] : []) as Promise<[any[], any]>,
      
      // Cheats récents (basé sur l'ID, approximation des 7 derniers jours)
      db.execute(`
        SELECT 
          'recent' as period,
          COUNT(*) as count
        FROM cheats 
        WHERE id > (SELECT MAX(id) - 100 FROM cheats)
        ${game ? 'AND call_of_duty = ?' : ''}
      `, game ? [game] : []) as Promise<[any[], any]>
    ]);

    const total = totalResult[0][0]?.total || 0;
    const byGame = byGameResult[0] || [];
    const byCategory = byCategoryResult[0] || [];
    const byPlatform = byPlatformResult[0] || [];
    const recent = recentResult[0] || [];

    // Calcul des stats VIP
    const vipStats = byGame.reduce((acc, item) => {
      acc.total += item.vip_count || 0;
      acc.percentage = total > 0 ? (acc.total / total) * 100 : 0;
      return acc;
    }, { total: 0, percentage: 0 });

    // Génération des données récentes (approximation basée sur l'ID)
    const recentCount = recent[0]?.count || 0;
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
      responseTime: Date.now() - startTime,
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

    console.log(`Cheats stats query completed: ${statsData.responseTime}ms`);
    return NextResponse.json(statsData);

  } catch (error) {
    console.error('Error fetching cheats stats:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch cheats stats',
        responseTime: Date.now() - startTime
      },
      { status: 500 }
    );
  }
}
