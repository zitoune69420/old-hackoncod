"use client";

import React, { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Vente, StatsKpis, DayData } from "@/types/products-sales";

interface StatsSectionProps {
  ventes: Vente[];
  recentVentes: Vente[];
}

export function StatsSection({ ventes, recentVentes }: StatsSectionProps) {
  // Calcul des données des 7 derniers jours
  const last7DaysData = useMemo((): DayData[] => {
    const formatKey = (date: Date) => {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    };

    const result: DayData[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date(now);
      day.setHours(0, 0, 0, 0);
      day.setDate(now.getDate() - i);
      const key = formatKey(day);
      const count = recentVentes.filter((vente) => {
        try {
          if (!vente.date) return false;
          const vd = new Date(vente.date);
          vd.setHours(0, 0, 0, 0);
          return formatKey(vd) === key;
        } catch {
          return false;
        }
      }).length;

      const label = day.toLocaleDateString('fr-FR', { weekday: 'short' });
      result.push({ key, label, count });
    }
    return result;
  }, [recentVentes]);

  // Calcul des KPIs
  const statsKpis = useMemo((): StatsKpis => {
    const total = last7DaysData.reduce((acc, d) => acc + d.count, 0);
    const avg = total / (last7DaysData.length || 1);
    const todayKey = (() => {
      const t = new Date();
      t.setHours(0, 0, 0, 0);
      const y = t.getFullYear();
      const m = String(t.getMonth() + 1).padStart(2, '0');
      const d = String(t.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    })();
    const today = last7DaysData.find(d => d.key === todayKey)?.count ?? 0;
    const best = last7DaysData.reduce<{ label: string; count: number }>(
      (acc, cur) => cur.count > acc.count ? { label: cur.label, count: cur.count } : acc,
      { label: last7DaysData[0]?.label ?? '-', count: last7DaysData[0]?.count ?? 0 }
    );

    const totalPrice = recentVentes.reduce((acc, vente) => acc + (parseFloat(vente.price) || 0), 0);
    const totalPriceWithoutBenefit = recentVentes.reduce((acc, vente) => acc + (parseFloat(vente.price_without_benefit || '0') || 0), 0);
    const totalBenefit = totalPrice - totalPriceWithoutBenefit;

    return { total, avg, today, best, totalPrice, totalBenefit };
  }, [last7DaysData, recentVentes]);

  // Calcul des statistiques globales
  const globalStats = useMemo(() => {
    const totalVentes = ventes.length;
    const totalRevenue = ventes.reduce((acc, vente) => acc + (parseFloat(vente.price) || 0), 0);
    const totalBenefit = ventes.reduce((acc, vente) => {
      const price = parseFloat(vente.price) || 0;
      const priceWithoutBenefit = parseFloat(vente.price_without_benefit || '0') || 0;
      return acc + (price - priceWithoutBenefit);
    }, 0);
    
    const comptesCount = ventes.filter(v => v.type === 'compte').length;
    const cheatsCount = ventes.filter(v => v.type === 'cheat').length;
    
    const soldCount = ventes.filter(v => v.buy_by).length;
    const pendingCount = ventes.filter(v => !v.buy_by).length;
    
    const avgPrice = totalVentes > 0 ? totalRevenue / totalVentes : 0;
    const avgBenefit = totalVentes > 0 ? totalBenefit / totalVentes : 0;

    return {
      totalVentes,
      totalRevenue,
      totalBenefit,
      comptesCount,
      cheatsCount,
      soldCount,
      pendingCount,
      avgPrice,
      avgBenefit
    };
  }, [ventes]);

  // Vérification des données après les hooks
  if (!ventes || ventes.length === 0) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 grid-cols-4 w-full">
          <div className="col-span-3">
            <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 h-full w-full">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Ventes des 7 derniers jours</CardTitle>
              </CardHeader>
              <CardContent className="w-full px-4">
                <div className="flex items-center justify-center h-32">
                  <div className="text-sm text-muted-foreground">Aucune donnée disponible</div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="flex flex-col gap-1 h-full">
            <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
              <div className="flex items-center gap-2 h-full">
                <p className="text-2xl font-bold ml-3">0 <span className="text-xs text-muted-foreground">Ventes</span></p>
              </div>
            </Card>
            <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
              <div className="flex items-center gap-2 h-full">
                <p className="text-2xl font-bold ml-3">€0.00 <span className="text-xs text-muted-foreground">Prix total</span></p>
              </div>
            </Card>
            <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
              <div className="flex items-center gap-2 h-full">
                <p className="text-2xl font-bold ml-3 text-green-500">€0.00 <span className="text-xs text-muted-foreground">Bénéfice</span></p>
              </div>
            </Card>
            <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
              <div className="flex items-center gap-2 h-full">
                <p className="text-2xl font-bold ml-3">0 <span className="text-xs text-muted-foreground">Aujourd&apos;hui</span></p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistiques globales */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total des ventes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{globalStats.totalVentes}</div>
            <p className="text-xs text-muted-foreground">Toutes les ventes</p>
          </CardContent>
        </Card>

        <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Chiffre d&apos;affaires</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">€{globalStats.totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Revenus totaux</p>
          </CardContent>
        </Card>

        <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Bénéfice total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">€{globalStats.totalBenefit.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Profit net</p>
          </CardContent>
        </Card>

        <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Prix moyen</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">€{globalStats.avgPrice.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Par vente</p>
          </CardContent>
        </Card>
      </div>

      {/* Répartition par type et statut */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
        <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Répartition par type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Comptes</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 bg-neutral-200 dark:bg-neutral-700 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full" 
                      style={{ width: `${globalStats.totalVentes > 0 ? (globalStats.comptesCount / globalStats.totalVentes) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">{globalStats.comptesCount}</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Cheats</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 bg-neutral-200 dark:bg-neutral-700 rounded-full h-2">
                    <div 
                      className="bg-purple-500 h-2 rounded-full" 
                      style={{ width: `${globalStats.totalVentes > 0 ? (globalStats.cheatsCount / globalStats.totalVentes) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">{globalStats.cheatsCount}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Statut des ventes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Vendues</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 bg-neutral-200 dark:bg-neutral-700 rounded-full h-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full" 
                      style={{ width: `${globalStats.totalVentes > 0 ? (globalStats.soldCount / globalStats.totalVentes) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">{globalStats.soldCount}</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">En attente</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 bg-neutral-200 dark:bg-neutral-700 rounded-full h-2">
                    <div 
                      className="bg-yellow-500 h-2 rounded-full" 
                      style={{ width: `${globalStats.totalVentes > 0 ? (globalStats.pendingCount / globalStats.totalVentes) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">{globalStats.pendingCount}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}