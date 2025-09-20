import { hasRole } from "@/lib/roles";
import { ProductsSalesClient } from "./products-sales-client";

export async function ProductsSales() {
  const [isAdmin, isVip, isPartner] = await Promise.all([
    hasRole('1182229673405599744'),
    hasRole('1410028698136084571'),
    hasRole('1315002620036775957')
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Toutes les Ventes
        </h1>
        <p className="text-muted-foreground">
          Gestion complète des ventes de comptes et cheats.
        </p>
      </div>

      <ProductsSalesClient
        userRoles={{
          isAdmin,
          isVip,
          isPartner
        }}
      />
    </div>
  );
}
