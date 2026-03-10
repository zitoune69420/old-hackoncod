import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Vente } from "@/types/products-sales";
import {
  computeLast7DaysData,
  computeStatsKpis,
  computeGlobalStats,
} from "@/lib/products-sales-stats";

interface StatsSectionProps {
  ventes: Vente[];
  recentVentes: Vente[];
}

export function StatsSection({ ventes, recentVentes }: StatsSectionProps) {
  const last7DaysData = computeLast7DaysData(recentVentes);
  const statsKpis = computeStatsKpis(last7DaysData, recentVentes);
  const globalStats = computeGlobalStats(ventes);

  // Vérification des données
  if (!ventes || ventes.length === 0) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 grid-cols-4 w-full">
          <div className="col-span-3">
            <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 h-full w-full">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Sales of the last 7 days</CardTitle>
              </CardHeader>
              <CardContent className="w-full px-4">
                <div className="flex items-center justify-center h-32">
                  <div className="text-sm text-muted-foreground">No data available</div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="flex flex-col gap-1 h-full">
            <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
              <div className="flex items-center gap-2 h-full">
                <p className="text-2xl font-bold ml-3">0 <span className="text-xs text-muted-foreground">Sales</span></p>
              </div>
            </Card>
            <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
              <div className="flex items-center gap-2 h-full">
                <p className="text-2xl font-bold ml-3">€0.00 <span className="text-xs text-muted-foreground">Total price</span></p>
              </div>
            </Card>
            <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
              <div className="flex items-center gap-2 h-full">
                <p className="text-2xl font-bold ml-3 text-green-500">€0.00 <span className="text-xs text-muted-foreground">Benefit</span></p>
              </div>
            </Card>
            <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
              <div className="flex items-center gap-2 h-full">
                <p className="text-2xl font-bold ml-3">0 <span className="text-xs text-muted-foreground">Today</span></p>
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
            <CardTitle className="text-sm text-muted-foreground">Total sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{globalStats.totalVentes}</div>
            <p className="text-xs text-muted-foreground">All sales</p>
          </CardContent>
        </Card>

        <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">€{globalStats.totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Total revenue</p>
          </CardContent>
        </Card>

        <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total benefit</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">€{globalStats.totalBenefit.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Total benefit</p>
          </CardContent>
        </Card>

        <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Average price</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">€{globalStats.avgPrice.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">By sale</p>
          </CardContent>
        </Card>
      </div>

      {/* Répartition par type et statut */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
        <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Distribution by type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Accounts</span>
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
            <CardTitle className="text-sm text-muted-foreground">Status of sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Sold</span>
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
                <span className="text-sm">Pending</span>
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