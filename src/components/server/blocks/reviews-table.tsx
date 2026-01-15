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
import React, { useState, useEffect, useRef } from "react";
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
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  const fetchingUsernames = useRef<Set<string>>(new Set());

  // Charger les usernames Discord progressivement
  useEffect(() => {
    const uniqueUserIds = new Set<string>();
    reviews.forEach(review => {
      if (review.user_id && !usernames[review.user_id] && !fetchingUsernames.current.has(review.user_id)) {
        uniqueUserIds.add(review.user_id);
      }
    });

    // Charger les usernames progressivement
    Array.from(uniqueUserIds).forEach((uid, index) => {
      setTimeout(() => {
        if (fetchingUsernames.current.has(uid)) return;
        
        fetchingUsernames.current.add(uid);
        
        fetch(`https://discord-lookup-api-beta-ten.vercel.app/v1/user/${uid}`)
          .then(response => {
            if (!response.ok) {
              fetchingUsernames.current.delete(uid);
              return null;
            }
            return response.json();
          })
          .then(data => {
            if (!data) {
              fetchingUsernames.current.delete(uid);
              return;
            }
            
            const username = data.username || data.global_name || `user-${uid.slice(0, 8)}`;
            setUsernames(prev => {
              if (prev[uid]) return prev;
              return {
                ...prev,
                [uid]: username
              };
            });
            
            fetchingUsernames.current.delete(uid);
          })
          .catch(error => {
            console.error(`Error fetching username for ${uid}:`, error);
            fetchingUsernames.current.delete(uid);
          });
      }, index * 100); // Délai de 100ms entre chaque requête
    });
  }, [reviews, usernames]);
  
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
              {usernames[review.user_id || ''] || review.user_id || '-'}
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
