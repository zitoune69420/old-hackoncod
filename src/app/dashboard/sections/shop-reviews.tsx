import { getAllShopReviews } from '@/lib/database-shop';
import { ShopReviewCard } from '@/components/client/blocks/shop-review-card';
import { getTranslations } from "@/lib/i18n";

export default async function ShopReviews() {
  const [reviews, t] = await Promise.all([getAllShopReviews(), getTranslations("shop.reviews")]) as [Awaited<ReturnType<typeof getAllShopReviews>>, (key: string) => string];

  // Filtrer uniquement les reviews visibles
  const visibleReviews = reviews.filter(review => review.is_visible);

  const sortedReviews = visibleReviews.sort(
    (a, b) =>
      new Date(b.created_at).getTime() -
      new Date(a.created_at).getTime()
  );

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-col">
        <div>
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-6">
          {sortedReviews.length > 0 ? (
            sortedReviews.map((review) => (
              <ShopReviewCard key={review.id} review={review} />
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <p className="text-muted-foreground">{t("noReviews")}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
