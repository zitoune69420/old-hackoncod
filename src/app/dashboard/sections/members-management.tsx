import { hasRole } from "@/lib/roles";
import { MembersManagementClient } from "./members-management-client";

export async function MembersManagement() {
  const [isAdmin, isVip, isPartner] = await Promise.all([
    hasRole('1182229673405599744'),
    hasRole('1410028698136084571'),
    hasRole('1315002620036775957')
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Gestion des Membres
        </h1>
        <p className="text-muted-foreground">
          Gérez la liste manuelle des membres pour les ventes.
        </p>
      </div>

      <MembersManagementClient
        userRoles={{
          isAdmin,
          isVip,
          isPartner
        }}
      />
    </div>
  );
}
