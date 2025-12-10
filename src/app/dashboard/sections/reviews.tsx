import { getReviews } from '@/lib/database';
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StarIcon } from "@heroicons/react/24/outline";
import ReviewsForm from '@/components/client/forms/reviews';
import { auth } from '@/auth';
import { getTranslations } from "@/lib/i18n";

interface Review {
  id: number;
  user_name: string;
  message: string;
  note: number;
  date_created: Date;
}

export default async function Reviews() {
  const reviews = await getReviews();
  const session = await auth();
  const t: (key: string) => string = await getTranslations("reviews");

  const renderStarRating = (rating: number) => (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, index) => (
        <StarIcon
          key={index}
          className={`size-4 ${index < rating
              ? "text-primary fill-primary"
              : "text-muted-foreground"
            }`}
        />
      ))}
    </div>
  );

  const renderReviewCard = (review: Review) => (
    <Card key={review.id} className="flex flex-col justify-between rounded-lg">
      <CardHeader>
        <h2 className="mb-1 text-sm font-semibold truncate">
          {review.user_name}
        </h2>
        <p className="leading-snug text-xs text-muted-foreground line-clamp-3">
          {review.message}
        </p>
      </CardHeader>
      <CardContent className="mt-auto flex items-end justify-end gap-1 pt-0">
        {renderStarRating(review.note)}
      </CardContent>
    </Card>
  );

  const sortedReviews = reviews.sort(
    (a, b) =>
      new Date(b.date_created ?? 0).getTime() -
      new Date(a.date_created ?? 0).getTime()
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
          {sortedReviews.map(renderReviewCard)}
        </div>
      </div>
    </div>
  );
}
