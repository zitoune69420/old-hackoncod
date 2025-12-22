import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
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
      return NextResponse.json({
        ...cached.data,
        cached: true
      });
    }

    const supabase = getSupabaseClient();

    // Requêtes en parallèle pour les stats
    const [totalResult, allGamesResult, withSteamResult, withClientResult] = await Promise.all([
      // Total des games
      supabase.from('game').select('*', { count: 'exact', head: true }),
      
      // Tous les games pour calculer les récents
      supabase.from('game').select('created_at'),
      
      // Games avec lien Steam
      supabase.from('game').select('steam', { count: 'exact', head: true }).not('steam', 'is', null),
      
      // Games avec client
      supabase.from('game').select('client', { count: 'exact', head: true }).not('client', 'is', null)
    ]);

    const total = totalResult.count || 0;
    const withSteam = withSteamResult.count || 0;
    const withClient = withClientResult.count || 0;

    // Calculer les games récents (30 derniers jours)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentGames = (allGamesResult.data || []).filter((game: any) => {
      if (!game.created_at) return false;
      return new Date(game.created_at) >= thirtyDaysAgo;
    });

    // Grouper par date
    const recentByDate = new Map<string, number>();
    recentGames.forEach((game: any) => {
      const date = new Date(game.created_at).toISOString().split('T')[0];
      recentByDate.set(date, (recentByDate.get(date) || 0) + 1);
    });

    const recent = Array.from(recentByDate.entries()).map(([date, count]) => ({
      date,
      count
    })).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);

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

    return NextResponse.json(statsData);

  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch games stats' },
      { status: 500 }
    );
  }
}
