"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { ReviewCard } from "@/components/client/blocks/review-card";
import { useTranslations } from "@/hooks/use-translations";
import { Loader2 } from "lucide-react";

const PAGE_SIZE = 12;

export type ReviewItem = {
  id: number | string;
  user_id?: string | null;
  user_name?: string;
  message: string;
  note: number;
  image?: string | null;
  date_created?: Date | string;
  created_at?: string;
};

interface ReviewsClientProps {
  initialReviews: ReviewItem[];
  initialHasMore: boolean;
}

export function ReviewsClient({ initialReviews, initialHasMore }: ReviewsClientProps) {
  const t = useTranslations("reviews");
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const offset = reviews.length;
      const res = await fetch(`/api/reviews?limit=${PAGE_SIZE}&offset=${offset}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      const list = (data.reviews || []).map((r: any) => ({
        ...r,
        date_created: r.date_created ?? r.created_at,
      }));
      setReviews((prev) => [...prev, ...list]);
      setHasMore(!!data.hasMore);
    } catch (err) {
      console.error("Load more reviews:", err);
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore, reviews.length]);

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-col">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-6">
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={{
                ...review,
                date_created: review.date_created ?? review.created_at,
              }}
            />
          ))}
        </div>
        {hasMore && (
          <div className="flex justify-center mt-6">
            <Button
              variant="outline"
              size="lg"
              onClick={loadMore}
              disabled={loading}
              className="min-w-[180px]"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("loadMore")}
                </>
              ) : (
                t("loadMore")
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
