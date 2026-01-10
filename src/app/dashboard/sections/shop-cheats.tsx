import { getActiveCheats } from "@/lib/database-shop";
import { ShopCheatsClient } from "./shop-cheats-client";
import { auth } from "@/auth";

export async function ShopCheats() {
  const products = await getActiveCheats();
  const session = await auth();
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Cheats</h1>
        <p className="text-muted-foreground">
          Parcourez notre sélection de cheats disponibles
        </p>
      </div>
      <ShopCheatsClient products={products} userId={session?.user?.id || null} />
    </div>
  );
}

