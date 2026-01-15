"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StarIcon } from "@heroicons/react/24/outline";
import { Badge } from "@/components/ui/badge";

interface ShopReviewCardProps {
  review: {
    id: string;
    user_id: string | null;
    product_type: string;
    product_id: string;
    rating: number;
    comment: string | null;
    image?: string | null;
    created_at: string;
  };
}

export function ShopReviewCard({ review }: ShopReviewCardProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [username, setUsername] = useState<string | null>(null);

  // Récupérer l'image de l'avis
  useEffect(() => {
    if (review.image) {
      setImageLoading(true);
      fetch(`/api/shop/reviews/images?path=${encodeURIComponent(review.image)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.url) {
            setImageUrl(data.url);
          }
        })
        .catch((error) => {
          console.error("Error loading shop review image:", error);
        })
        .finally(() => {
          setImageLoading(false);
        });
    }
  }, [review.image]);

  // Récupérer le nom d'utilisateur Discord
  useEffect(() => {
    if (review.user_id) {
      fetch(`https://discord-lookup-api-beta-ten.vercel.app/v1/user/${review.user_id}`)
        .then((res) => {
          if (!res.ok) return null;
          return res.json();
        })
        .then((data) => {
          if (data?.username) {
            setUsername(data.username);
          }
        })
        .catch((error) => {
          console.error("Error loading Discord user:", error);
        });
    }
  }, [review.user_id]);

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

  const productTypeLabels: { [key: string]: string } = {
    cheat: "Cheat",
    service: "Service",
    account: "Compte"
  };

  return (
    <Card className="flex flex-col justify-between rounded-lg">
      <CardHeader>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm font-semibold truncate">
            {username || review.user_id || "Utilisateur"}
          </h2>
          <Badge variant="outline">
            {productTypeLabels[review.product_type] || review.product_type}
          </Badge>
        </div>
        {review.comment && (
          <p className="leading-snug text-xs text-muted-foreground line-clamp-3">
            {review.comment}
          </p>
        )}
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
        {renderStarRating(review.rating)}
      </CardContent>
    </Card>
  );
}
