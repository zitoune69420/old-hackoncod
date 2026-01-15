import { getReviews } from '@/lib/database';
import ReviewsForm from '@/components/client/forms/reviews';
import { ReviewCard } from '@/components/client/blocks/review-card';
import { auth } from '@/auth';
import { getTranslations } from "@/lib/i18n";

export default async function Reviews() {
  const reviews = await getReviews();
  const session = await auth();
  const t: (key: string) => string = await getTranslations("reviews");

  const sortedReviews = reviews.sort(
    (a, b) =>
      new Date(b.date_created ?? b.created_at ?? 0).getTime() -
      new Date(a.date_created ?? a.created_at ?? 0).getTime()
  );

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-col">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">{t("title")}</h1>
            <p className="text-sm text-muted-foreground">
              {t("description")}
            </p>
          </div>
          <ReviewsForm session={session} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-6">
          {sortedReviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      </div>
    </div>
  );
}
