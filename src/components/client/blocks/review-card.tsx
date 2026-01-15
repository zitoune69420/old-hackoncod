"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StarIcon } from "@heroicons/react/24/outline";

interface ReviewCardProps {
  review: {
    id: number | string;
    user_name?: string;
    user_id?: string | null;
    message: string;
    note: number;
    image?: string | null;
    date_created?: Date | string;
    created_at?: string;
  };
}

export function ReviewCard({ review }: ReviewCardProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);

  useEffect(() => {
    if (review.image) {
      setImageLoading(true);
      fetch(`/api/reviews/images?path=${encodeURIComponent(review.image)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.url) {
            setImageUrl(data.url);
          }
        })
        .catch((error) => {
          console.error("Error loading review image:", error);
        })
        .finally(() => {
          setImageLoading(false);
        });
    }
  }, [review.image]);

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

  const userName = review.user_name || review.user_id || "Utilisateur";

  return (
    <Card className="flex flex-col justify-between rounded-lg">
      <CardHeader>
        <h2 className="mb-1 text-sm font-semibold truncate">
          {userName}
        </h2>
        <p className="leading-snug text-xs text-muted-foreground line-clamp-3">
          {review.message}
        </p>
        {imageUrl && (
          <div className="mt-3 w-full aspect-video rounded-md overflow-hidden border">
            <img
              src={imageUrl}
              alt="Image de l'avis"
              className="w-full h-full object-cover"
            />
          </div>
        )}
        {imageLoading && (
          <div className="mt-3 w-full aspect-video bg-muted animate-pulse rounded-md" />
        )}
      </CardHeader>
      <CardContent className="mt-auto flex items-end justify-end gap-1 pt-0">
        {renderStarRating(review.note)}
      </CardContent>
    </Card>
  );
}
