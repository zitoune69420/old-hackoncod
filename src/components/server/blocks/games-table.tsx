"use client";

import { Game } from "@/types/game";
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
import { CheckIcon, XIcon } from "lucide-react";
import { XCircleIcon } from "lucide-react";

interface GamesTableProps {
  games: Game[];
  onSort: (field: keyof Game) => void;
  sortField: keyof Game;
  sortDirection: "asc" | "desc";
  onEdit: (game: Game) => void;
  onDelete: (id: string) => void;
}

export function GamesTable({
  games,
  onSort,
  sortField,
  sortDirection,
  onEdit,
  onDelete
}: GamesTableProps) {
  const t = useTranslations("adminGames");
  
  const truncateText = (text: string | undefined, maxLength: number = 10) => {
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
          <TableHead>{t("tableHeaders.image")}</TableHead>
          <TableHead
            className="cursor-pointer"
            onClick={() => onSort("displayed")}
          >
            <div className="flex items-center gap-1">
              {t("tableHeaders.displayed")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </div>
          </TableHead>
          <TableHead>{t("tableHeaders.steamLink")}</TableHead>
          <TableHead>{t("tableHeaders.downloadLink")}</TableHead>
          <TableHead>{t("tableHeaders.clientLink")}</TableHead>
          <TableHead>{t("tableHeaders.actions")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {games.map((game) => (
          <TableRow key={game.id}>
            <TableCell title={game.id}>{game.id.substring(0, 8)}</TableCell>
            <TableCell>{game.title}</TableCell>
            <TableCell title={game.description}>
              {truncateText(game.description)}
            </TableCell>
            <TableCell title={game.image || ''}>
              {truncateText(game.image || '')}
            </TableCell>
            <TableCell>
              {game.displayed ? (
                <CheckIcon className="h-4 w-4 text-green-400" />
              ) : (
                <XIcon className="h-4 w-4 text-red-400" />
              )}
            </TableCell>
            <TableCell title={game.steam || ''}>
              {truncateText(game.steam || '')}
            </TableCell>
            <TableCell title={game.link || ''}>
              {truncateText(game.link || '')}
            </TableCell>
            <TableCell title={game.client || ''}>
              {truncateText(game.client || '')}
            </TableCell>
            <TableCell>
              <div className="flex gap-2">
                <button
                  className="p-1 hover:bg-accent rounded"
                  onClick={() => onEdit(game)}
                >
                  <PencilIcon className="h-4 w-4" />
                </button>
                <button
                  className="p-1 hover:bg-accent rounded"
                  onClick={() => onDelete(game.id)}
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
