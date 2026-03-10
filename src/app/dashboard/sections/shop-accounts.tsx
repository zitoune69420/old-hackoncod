import { getActiveAccounts } from "@/lib/database-shop";
import { ShopAccountsClient } from "./shop-accounts-client";
import { auth } from "@/auth";

export async function ShopAccounts() {
  const [products, session] = await Promise.all([getActiveAccounts(), auth()]);
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Comptes</h1>
        <p className="text-muted-foreground">
          Parcourez notre sélection de comptes disponibles
        </p>
      </div>
      <ShopAccountsClient products={products} userId={session?.user?.id || null} />
    </div>
  );
}

