import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import React from "react";

interface AdminFilesHeaderProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  onUploadClick: () => void;
}

export function AdminFilesHeader({ searchTerm, onSearchChange, onUploadClick }: AdminFilesHeaderProps) {
  return (
    <div className="flex justify-between items-center">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Gestionnaire de fichiers</h1>
          <p className="text-sm text-muted-foreground">
            Gérez tous les fichiers uploadés
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={onUploadClick}>
          <PlusIcon className="h-4 w-4 mr-2" />
          Upload
        </Button>
        <div className="relative w-64">
          <MagnifyingGlassIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>
    </div>
  );
}
