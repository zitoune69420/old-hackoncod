import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';

const ADMIN_ROLE_ID = '1182229673405599744';

// Cache pour les stats games
const statsCache = new Map<string, { data: any; timestamp: number }>();
const STATS_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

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
    // Clé de cache
    const cacheKey = 'games:stats';
    
    // Vérification du cache
    const cached = statsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < STATS_CACHE_TTL) {
      console.log(`Cache hit for games stats: ${Date.now() - startTime}ms`);
      return NextResponse.json({
        ...cached.data,
        cached: true,
        responseTime: Date.now() - startTime
      });
    }

    // Requêtes en parallèle pour les stats
    const [totalResult, recentResult, withSteamResult, withClientResult] = await Promise.all([
      // Total des games
      db.execute('SELECT COUNT(*) as total FROM games') as Promise<[any[], any]>,
      
      // Games récents (basé sur created_at si disponible, sinon id)
      db.execute(`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as count
        FROM games 
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 7
      `) as Promise<[any[], any]>,
      
      // Games avec lien Steam
      db.execute(`
        SELECT COUNT(*) as count
        FROM games 
        WHERE steam_link IS NOT NULL AND steam_link != ''
      `) as Promise<[any[], any]>,
      
      // Games avec client
      db.execute(`
        SELECT COUNT(*) as count
        FROM games 
        WHERE client_link IS NOT NULL AND client_link != ''
      `) as Promise<[any[], any]>
    ]);

    const total = totalResult[0][0]?.total || 0;
    const recent = recentResult[0] || [];
    const withSteam = withSteamResult[0][0]?.count || 0;
    const withClient = withClientResult[0][0]?.count || 0;

    // Génération des données des 7 derniers jours
    const last7Days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayData = recent.find((item: any) => item.date === dateStr);
      last7Days.push({
        date: dateStr,
        count: dayData?.count || 0,
        day: date.toLocaleDateString('fr-FR', { weekday: 'short' })
      });
    }

    const statsData = {
      total,
      features: {
        withSteam,
        withClient,
        steamPercentage: total > 0 ? (withSteam / total) * 100 : 0,
        clientPercentage: total > 0 ? (withClient / total) * 100 : 0
      },
      recent: {
        last7Days,
        totalRecent: recent.reduce((sum: number, item: any) => sum + item.count, 0)
      },
      responseTime: Date.now() - startTime,
      cached: false
    };

    // Mise en cache
    statsCache.set(cacheKey, {
      data: statsData,
      timestamp: Date.now()
    });

    // Nettoyage du cache
    if (statsCache.size > 20) {
      const entries = Array.from(statsCache.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      statsCache.clear();
      entries.slice(0, 20).forEach(([key, value]) => statsCache.set(key, value));
    }

    console.log(`Games stats query completed: ${statsData.responseTime}ms`);
    return NextResponse.json(statsData);

  } catch (error) {
    console.error('Error fetching games stats:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch games stats',
        responseTime: Date.now() - startTime
      },
      { status: 500 }
    );
  }
}
