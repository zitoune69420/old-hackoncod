"use client";

import { Video } from "@/types/video";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  TableHead,
} from "@/components/ui/table";
import {
  ArrowsUpDownIcon,
  PencilIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import React from "react";
import { useTranslations } from "@/hooks/use-translations";

interface VideosTableProps {
  videos: Video[];
  onSort: (field: keyof Video) => void;
  sortField: keyof Video;
  sortDirection: "asc" | "desc";
  onEdit: (video: Video) => void;
  onDelete: (id: number) => void;
}

export function VideosTable({
  videos,
  onSort,
  sortField,
  sortDirection,
  onEdit,
  onDelete
}: VideosTableProps) {
  const t = useTranslations("adminVideos");
  
  const truncateText = (text: string | undefined, maxLength: number = 20) => {
    if (!text) return "";
    return text.length > maxLength
      ? text.substring(0, maxLength) + "..."
      : text;
  };

  return (
    <Table className="mt-4">
      <TableHeader>
        <TableRow>
          <TableHead
            className="cursor-pointer"
            onClick={() => onSort("id")}
          >
            <div className="flex items-center gap-1">
              {t("tableHeaders.id")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </div>
          </TableHead>
          <TableHead
            className="cursor-pointer"
            onClick={() => onSort("title")}
          >
            <div className="flex items-center gap-1">
              {t("tableHeaders.title")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </div>
          </TableHead>
          <TableHead>{t("tableHeaders.description")}</TableHead>
          <TableHead>{t("tableHeaders.thumbnail")}</TableHead>
          <TableHead>{t("tableHeaders.videoUrl")}</TableHead>
          <TableHead>{t("tableHeaders.actions")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {videos.map((video) => (
          <TableRow key={video.id}>
            <TableCell title={String(video.id)}>{String(video.id).substring(0, 8)}</TableCell>
            <TableCell>{video.title}</TableCell>
            <TableCell title={video.description || ''}>
              {truncateText(video.description || '')}
            </TableCell>
            <TableCell title={video.image || ''}>
              {truncateText(video.image || '')}
            </TableCell>
            <TableCell title={video.link}>
              {truncateText(video.link)}
            </TableCell>
            <TableCell>
              <div className="flex gap-2">
                <button
                  className="p-1 hover:bg-accent rounded"
                  onClick={() => onEdit(video)}
                >
                  <PencilIcon className="h-4 w-4" />
                </button>
                <button
                  className="p-1 hover:bg-accent rounded"
                  onClick={() => onDelete(Number(video.id))}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
