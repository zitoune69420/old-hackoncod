"use client";

import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import React from "react";
import { useTranslations } from "@/hooks/use-translations";

interface AdminShopReviewsHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAddReview?: () => void;
}

export function AdminShopReviewsHeader({ searchQuery, onSearchChange, onAddReview }: AdminShopReviewsHeaderProps) {
  const t = useTranslations("adminShop.reviews");
  
  return (
    <div className="flex items-center justify-between gap-4 flex-wrap">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <div className="relative flex-1 min-w-[200px]">
          <MagnifyingGlassIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8"
          />
        </div>
        {onAddReview && (
          <Button onClick={onAddReview} size="sm" className="shrink-0">
            <PlusIcon className="h-4 w-4 mr-1" />
            {t("addReview")}
          </Button>
        )}
      </div>
    </div>
  );
}
