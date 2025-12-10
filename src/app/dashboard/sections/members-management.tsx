import { hasRole } from "@/lib/roles";
import { getTranslations } from "@/lib/i18n";
import { MembersManagementClient } from "./members-management-client";

export async function MembersManagement() {
  const t: (key: string) => string = await getTranslations("members");
  const [isAdmin, isVip, isPartner] = await Promise.all([
    hasRole('1182229673405599744'),
    hasRole('1410028698136084571'),
    hasRole('1315002620036775957')
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("title")}
        </h1>
        <p className="text-muted-foreground">
          {t("description")}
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
