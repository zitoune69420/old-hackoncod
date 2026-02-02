import { getReviewsPaginated } from '@/lib/database';
import ReviewsForm from '@/components/client/forms/reviews';
import { ReviewsClient } from './reviews-client';
import { auth } from '@/auth';
import { getTranslations } from "@/lib/i18n";

const INITIAL_PAGE_SIZE = 12;

export default async function Reviews() {
  const session = await auth();
  const t: (key: string) => string = await getTranslations("reviews");
  const { data: initialReviews, hasMore: initialHasMore } = await getReviewsPaginated(
    INITIAL_PAGE_SIZE,
    0
  );

  const normalized = (initialReviews || []).map((r: any) => ({
    ...r,
    date_created: r.date_created ?? r.created_at,
  }));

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

        <ReviewsClient initialReviews={normalized} initialHasMore={initialHasMore} />
      </div>
    </div>
  );
}
