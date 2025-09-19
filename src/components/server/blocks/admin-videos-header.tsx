import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import React from "react";

interface AdminVideosHeaderProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  onAddClick: () => void;
}

export function AdminVideosHeader({ searchTerm, onSearchChange, onAddClick }: AdminVideosHeaderProps) {
  return (
    <div className="flex justify-between items-center">
      <div className="flex-col">
        <h1 className="text-3xl font-bold">All Videos</h1>
        <p className="text-sm text-muted-foreground">
          Here are all the videos available on the platform.
        </p>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8 w-[200px]"
          />
        </div>
        <Button className="cursor-pointer" onClick={onAddClick}>
          <PlusIcon className="h-4 w-4" />
          Add Video
        </Button>
      </div>
    </div>
  );
}
