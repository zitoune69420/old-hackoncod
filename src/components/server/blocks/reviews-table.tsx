"use client";

import { Review } from "@/types/review";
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
import { ReviewImageCell } from "@/components/client/blocks/review-image-cell";

type SortField = "id" | "user_id" | "message" | "note" | "created_at";
type SortOrder = "asc" | "desc";

interface ReviewsTableProps {
  reviews: Review[];
  onSort: (field: SortField) => void;
  sortField: SortField;
  sortOrder: SortOrder;
  onEdit: (review: Review) => void;
  onDelete: (id: string) => void;
}

export function ReviewsTable({
  reviews,
  onSort,
  sortField,
  sortOrder,
  onEdit,
  onDelete
}: ReviewsTableProps) {
  const t = useTranslations("adminReviews");
  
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
              {t("tableHeaders.username")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("message")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.message")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>{t("tableHeaders.image")}</TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("note")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.rating")}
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
            <TableCell className="max-w-md truncate">
              {review.message}
            </TableCell>
            <TableCell>
              <ReviewImageCell imagePath={review.image} />
            </TableCell>
            <TableCell>
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <StarIcon
                    key={index}
                    className={`size-4 ${index < review.note
                        ? "text-primary fill-primary"
                        : "text-muted-foreground"
                      }`}
                  />
                ))}
              </div>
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
