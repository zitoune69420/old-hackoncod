import { auth } from "@/auth";
import { ProductsPurchasesClient } from "./products-purchases-client";

export async function ProductsPurchases() {  
  const session = await auth();
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Mes Achats
        </h1>
        <p className="text-muted-foreground">
          Historique de tous vos achats de comptes et cheats
        </p>
      </div>

      <ProductsPurchasesClient 
        session={session ?? null}
      />
    </div>
  );
}
