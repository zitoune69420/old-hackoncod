"use client";

import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import React from "react";
import { useTranslations } from "@/hooks/use-translations";

interface AdminShopReviewsHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function AdminShopReviewsHeader({ searchQuery, onSearchChange }: AdminShopReviewsHeaderProps) {
  const t = useTranslations("adminShop.reviews");
  
  return (
    <div className="flex items-center justify-between">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>
    </div>
  );
}
