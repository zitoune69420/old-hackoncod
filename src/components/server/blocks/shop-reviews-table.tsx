"use client";

import { ShopReview } from "@/types/shop";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  TableHead,
} from "@/components/ui/table";
import {
  StarIcon,
  ArrowsUpDownIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import React from "react";
import { useTranslations } from "@/hooks/use-translations";
import { ShopReviewImageCell } from "@/components/client/blocks/shop-review-image-cell";
import { Switch } from "@/components/ui/switch";

type SortField = "id" | "user_id" | "product_type" | "product_id" | "rating" | "comment" | "is_visible" | "created_at";
type SortOrder = "asc" | "desc";

interface ShopReviewsTableProps {
  reviews: ShopReview[];
  onSort: (field: SortField) => void;
  sortField: SortField;
  sortOrder: SortOrder;
  onEdit: (review: ShopReview) => void;
  onDelete: (id: string) => void;
}

export function ShopReviewsTable({
  reviews,
  onSort,
  sortField,
  sortOrder,
  onEdit,
  onDelete
}: ShopReviewsTableProps) {
  const t = useTranslations("adminShop.reviews");
  
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("id")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.id")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("user_id")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.userId")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("product_type")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.productType")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("product_id")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.productId")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("comment")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.comment")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>{t("tableHeaders.image")}</TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("rating")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.rating")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("is_visible")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.visible")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("created_at")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.date")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>{t("tableHeaders.actions")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reviews.map((review) => (
          <TableRow key={review.id}>
            <TableCell title={review.id}>{review.id.substring(0, 8)}</TableCell>
            <TableCell className="font-medium">
              {review.user_id || '-'}
            </TableCell>
            <TableCell>{review.product_type}</TableCell>
            <TableCell title={review.product_id}>{review.product_id.substring(0, 8)}</TableCell>
            <TableCell className="max-w-md truncate">
              {review.comment || '-'}
            </TableCell>
            <TableCell>
              <ShopReviewImageCell imagePath={review.image} />
            </TableCell>
            <TableCell>
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <StarIcon
                    key={index}
                    className={`size-4 ${index < review.rating
                        ? "text-primary fill-primary"
                        : "text-muted-foreground"
                      }`}
                  />
                ))}
              </div>
            </TableCell>
            <TableCell>
              <Switch checked={review.is_visible} disabled />
            </TableCell>
            <TableCell>
              {new Date(review.created_at ?? "").toLocaleDateString()}
            </TableCell>
            <TableCell>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onEdit(review)}
                >
                  {t("edit")}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => onDelete(review.id)}
                >
                  {t("delete")}
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
