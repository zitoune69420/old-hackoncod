import { auth } from "@/auth";
import { getTranslations } from "@/lib/i18n";
import { ProductsPurchasesClient } from "./products-purchases-client";

export async function ProductsPurchases() {  
  const session = await auth();
  const t: (key: string) => string = await getTranslations("purchases");
  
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

      <ProductsPurchasesClient 
        session={session ?? null}
      />
    </div>
  );
}
