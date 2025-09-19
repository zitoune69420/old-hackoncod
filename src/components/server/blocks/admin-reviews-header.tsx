import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import React from "react";

interface AdminReviewsHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function AdminReviewsHeader({ searchQuery, onSearchChange }: AdminReviewsHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Reviews Management</h1>
          <p className="text-sm text-muted-foreground">
            Manage user reviews.
          </p>
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search reviews..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>
    </div>
  );
}
