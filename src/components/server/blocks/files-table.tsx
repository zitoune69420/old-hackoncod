"use client";

import { FileRecord } from "@/types/file";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  TableHead,
} from "@/components/ui/table";
import {
  ArrowDownTrayIcon,
  TrashIcon,
  DocumentDuplicateIcon,
  ArrowsUpDownIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import React from "react";
import { useTranslations } from "@/hooks/use-translations";

interface FilesTableProps {
  files: FileRecord[];
  onSort: (field: keyof FileRecord) => void;
  sortField: keyof FileRecord;
  sortDirection: "asc" | "desc";
  onDownload: (file: FileRecord) => void;
  onCopyLink: (file: FileRecord) => void;
  onDelete: (id: string) => void;
}

export function FilesTable({
  files,
  onSort,
  sortField,
  sortDirection,
  onDownload,
  onCopyLink,
  onDelete
}: FilesTableProps) {
  const t = useTranslations("adminFiles");
  
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return `0 ${t("fileSize.bytes")}`;
    const k = 1024;
    const sizes = [t("fileSize.bytes"), t("fileSize.kb"), t("fileSize.mb"), t("fileSize.gb")];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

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
              onClick={() => onSort("name")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.name")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("type")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.type")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("size")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.size")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>
            <Button
              variant="ghost"
              onClick={() => onSort("createdAt")}
              className="flex items-center gap-1"
            >
              {t("tableHeaders.dateOfCreation")}
              <ArrowsUpDownIcon className="h-4 w-4" />
            </Button>
          </TableHead>
          <TableHead>{t("tableHeaders.actions")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {files.map((file) => (
          <TableRow key={file.id}>
            <TableCell title={file.id}>{file.id.substring(0, 8)}</TableCell>
            <TableCell className="font-medium">{file.name}</TableCell>
            <TableCell>{file.type}</TableCell>
            <TableCell>{formatFileSize(file.size)}</TableCell>
            <TableCell>{formatDate(file.createdAt)}</TableCell>
            <TableCell className="text-right">
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onCopyLink(file)}
                >
                  <DocumentDuplicateIcon className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDownload(file)}
                >
                  <ArrowDownTrayIcon className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(file.id)}
                >
                  <TrashIcon className="h-4 w-4" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
