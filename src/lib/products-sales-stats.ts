import type { Vente, StatsKpis, DayData } from "@/types/products-sales";

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeLast7DaysData(recentVentes: Vente[]): DayData[] {
  const result: DayData[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(now.getDate() - i);
    const key = formatDateKey(day);
    const count = recentVentes.filter((vente) => {
      try {
        if (!vente.date) return false;
        const vd = new Date(vente.date);
        vd.setHours(0, 0, 0, 0);
        return formatDateKey(vd) === key;
      } catch {
        return false;
      }
    }).length;
    const label = day.toLocaleDateString("fr-FR", { weekday: "short" });
    result.push({ key, label, count });
  }
  return result;
}

export function computeStatsKpis(
  last7DaysData: DayData[],
  recentVentes: Vente[]
): StatsKpis {
  const total = last7DaysData.reduce((acc, d) => acc + d.count, 0);
  const avg = total / (last7DaysData.length || 1);
  const todayKey = formatDateKey(new Date());
  const today = last7DaysData.find((d) => d.key === todayKey)?.count ?? 0;
  const best = last7DaysData.reduce<{ label: string; count: number }>(
    (acc, cur) =>
      cur.count > acc.count ? { label: cur.label, count: cur.count } : acc,
    { label: last7DaysData[0]?.label ?? "-", count: last7DaysData[0]?.count ?? 0 }
  );
  const totalPrice = recentVentes.reduce(
    (acc, vente) => acc + (parseFloat(vente.price?.toString() ?? "0") || 0),
    0
  );
  const totalPriceWithoutBenefit = recentVentes.reduce(
    (acc, vente) =>
      acc +
      (parseFloat(vente.og_price?.toString() ?? "0") || 0),
    0
  );
  const totalBenefit = totalPrice - totalPriceWithoutBenefit;

  return { total, avg, today, best, totalPrice, totalBenefit };
}

export function computeGlobalStats(ventes: Vente[]) {
  const totalVentes = ventes.length;
  const totalRevenue = ventes.reduce(
    (acc, vente) => acc + (parseFloat(vente.price?.toString() ?? "0") || 0),
    0
  );
  const totalBenefit = ventes.reduce((acc, vente) => {
    const price = parseFloat(vente.price?.toString() ?? "0") || 0;
    const priceWithoutBenefit =
      parseFloat(vente.og_price?.toString() ?? "0") || 0;
    return acc + (price - priceWithoutBenefit);
  }, 0);

  const comptesCount = ventes.filter((v) => v.type === "compte").length;
  const cheatsCount = ventes.filter((v) => v.type === "cheat").length;
  const soldCount = ventes.filter((v) => v.buy_by).length;
  const pendingCount = ventes.filter((v) => !v.buy_by).length;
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
    avgBenefit,
  };
}
