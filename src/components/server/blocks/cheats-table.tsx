"use client";

import { Cheat } from "@/types/cheat";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  TableHead,
} from "@/components/ui/table";
import {
  CheckIcon,
  XMarkIcon,
  ArrowsUpDownIcon,
  PencilIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { useTranslations } from "@/hooks/use-translations";

interface CheatsTableProps {
  cheats: Cheat[];
  onSort: (field: keyof Cheat) => void;
  sortField: keyof Cheat;
  sortDirection: "asc" | "desc";
  onEdit: (cheat: Cheat) => void;
  onDelete: (id: string) => void;
  gameTitles?: Record<string, string>;
}

export function CheatsTable({ 
  cheats, 
  onSort, 
  sortField, 
  sortDirection, 
  onEdit, 
  onDelete,
  gameTitles = {}
}: CheatsTableProps) {
  const t = useTranslations("adminCheats");
  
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
            onClick={() => onSort("name")}
          >
            <div className="flex items-center gap-1">
              {t("tableHeaders.name")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </div>
          </TableHead>
          <TableHead
            className="cursor-pointer"
            onClick={() => onSort("mode")}
          >
            <div className="flex items-center gap-1">
              {t("tableHeaders.mode")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </div>
          </TableHead>
          <TableHead
            className="cursor-pointer"
            onClick={() => onSort("extension")}
          >
            <div className="flex items-center gap-1">
              {t("tableHeaders.extension")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </div>
          </TableHead>
          <TableHead
            className="cursor-pointer"
            onClick={() => onSort("game_id")}
          >
            <div className="flex items-center gap-1">
              {t("tableHeaders.game")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </div>
          </TableHead>
          <TableHead
            className="cursor-pointer"
            onClick={() => onSort("crack")}
          >
            <div className="flex items-center gap-1">
              {t("tableHeaders.crack")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </div>
          </TableHead>
          <TableHead
            className="cursor-pointer"
            onClick={() => onSort("client")}
          >
            <div className="flex items-center gap-1">
              {t("tableHeaders.client")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </div>
          </TableHead>
          <TableHead
            className="cursor-pointer"
            onClick={() => onSort("vip")}
          >
            <div className="flex items-center gap-1">
              {t("tableHeaders.vip")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </div>
          </TableHead>
          <TableHead
            className="cursor-pointer"
            onClick={() => onSort("semi_vip")}
          >
            <div className="flex items-center gap-1">
              {t("tableHeaders.semiVip")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </div>
          </TableHead>
          <TableHead>{t("tableHeaders.link")}</TableHead>
          <TableHead>{t("tableHeaders.actions")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {cheats.map((cheat) => (
          <TableRow key={cheat.id}>
            <TableCell title={cheat.id}>{cheat.id.substring(0, 8)}</TableCell>
            <TableCell>{cheat.name}</TableCell>
            <TableCell>{cheat.mode}</TableCell>
            <TableCell>{cheat.extension}</TableCell>
            <TableCell>{cheat.game_id ? (gameTitles[cheat.game_id] || cheat.game_id.substring(0, 8)) : 'N/A'}</TableCell>
            <TableCell>
              {cheat.crack ? (
                <CheckIcon className="h-4 w-4 text-green-400" />
              ) : (
                <XMarkIcon className="h-4 w-4 text-red-400" />
              )}
            </TableCell>
            <TableCell>
              {cheat.client ? (
                <CheckIcon className="h-4 w-4 text-green-400" />
              ) : (
                <XMarkIcon className="h-4 w-4 text-red-400" />
              )}
            </TableCell>
            <TableCell>
              {cheat.vip ? (
                <CheckIcon className="h-4 w-4 text-green-400" />
              ) : (
                <XMarkIcon className="h-4 w-4 text-red-400" />
              )}
            </TableCell>
            <TableCell>
              {(cheat as any).semi_vip ? (
                <CheckIcon className="h-4 w-4 text-green-400" />
              ) : (
                <XMarkIcon className="h-4 w-4 text-red-400" />
              )}
            </TableCell>
            <TableCell>
              <a
                href={cheat.link || ''}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 hover:underline"
              >
                {t("download")}
              </a>
            </TableCell>
            <TableCell>
              <div className="flex gap-2">
                <button
                  className="p-1 hover:bg-accent rounded"
                  onClick={() => onEdit(cheat)}
                >
                  <PencilIcon className="h-4 w-4" />
                </button>
                <button
                  className="p-1 hover:bg-accent rounded"
                  onClick={() => onDelete(cheat.id)}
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
