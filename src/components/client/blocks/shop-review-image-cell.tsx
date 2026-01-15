"use client";

import { useState, useEffect } from "react";

interface ShopReviewImageCellProps {
  imagePath: string | null | undefined;
}

export function ShopReviewImageCell({ imagePath }: ShopReviewImageCellProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (imagePath) {
      setLoading(true);
      fetch(`/api/shop/reviews/images?path=${encodeURIComponent(imagePath)}`)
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
          setLoading(false);
        });
    }
  }, [imagePath]);

  if (!imagePath) {
    return <span className="text-muted-foreground">-</span>;
  }

  if (loading) {
    return <div className="w-12 h-12 bg-muted animate-pulse rounded" />;
  }

  if (!imageUrl) {
    return <span className="text-muted-foreground text-xs">Erreur</span>;
  }

  return (
    <div className="w-12 h-12 rounded overflow-hidden border">
      <img
        src={imageUrl}
        alt="Image de l'avis"
        className="w-full h-full object-cover"
      />
    </div>
  );
}
