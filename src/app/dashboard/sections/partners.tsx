import { hasRole } from "@/lib/roles";
import PartnersClient from "./partners-client";

export async function Partners() {  
  
  const [isAdmin, isVip, isPartner] = await Promise.all([
    hasRole('1182229673405599744'), 
    hasRole('1410028698136084571'), 
    hasRole('1315002620036775957') 
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Partners
        </h1>
        <p className="text-muted-foreground">
          Manage Discord messages and partner communications
        </p>
      </div>

      <PartnersClient 
        userRoles={{
          isAdmin,
          isVip,
          isPartner
        }}
      />
    </div>
  );
}
