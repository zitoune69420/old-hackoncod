import { getActiveServices } from "@/lib/database-shop";
import { ShopServicesClient } from "./shop-services-client";
import { auth } from "@/auth";

export async function ShopServices() {
  const [products, session] = await Promise.all([getActiveServices(), auth()]);
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Services</h1>
        <p className="text-muted-foreground">
          Parcourez notre sélection de services disponibles
        </p>
      </div>
      <ShopServicesClient products={products} userId={session?.user?.id || null} />
    </div>
  );
}

