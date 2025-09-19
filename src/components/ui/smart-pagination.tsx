import React from 'react';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

interface SmartPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  showPages?: number; // Nombre de pages à afficher autour de la page actuelle
  className?: string;
}

export function SmartPagination({
  currentPage,
  totalPages,
  onPageChange,
  showPages = 5,
  className = "mt-4"
}: SmartPaginationProps) {
  if (totalPages <= 1) return null;

  const halfShow = Math.floor(showPages / 2);
  
  let startPage = Math.max(1, currentPage - halfShow);
  let endPage = Math.min(totalPages, currentPage + halfShow);
  
  // Ajuster si on est proche du début ou de la fin
  if (currentPage <= halfShow) {
    endPage = Math.min(totalPages, showPages);
  }
  if (currentPage > totalPages - halfShow) {
    startPage = Math.max(1, totalPages - showPages + 1);
  }

  const pages = [];

  // Page 1
  if (startPage > 1) {
    pages.push(
      <PaginationItem key={1}>
        <PaginationLink
          onClick={() => onPageChange(1)}
          isActive={currentPage === 1}
        >
          1
        </PaginationLink>
      </PaginationItem>
    );
    
    // Ellipsis si nécessaire
    if (startPage > 2) {
      pages.push(
        <PaginationItem key="ellipsis-start">
          <span className="px-3 py-2 text-sm text-muted-foreground">...</span>
        </PaginationItem>
      );
    }
  }
  
  // Pages autour de la page actuelle
  for (let i = startPage; i <= endPage; i++) {
    pages.push(
      <PaginationItem key={i}>
        <PaginationLink
          onClick={() => onPageChange(i)}
          isActive={currentPage === i}
        >
          {i}
        </PaginationLink>
      </PaginationItem>
    );
  }
  
  // Dernière page
  if (endPage < totalPages) {
    // Ellipsis si nécessaire
    if (endPage < totalPages - 1) {
      pages.push(
        <PaginationItem key="ellipsis-end">
          <span className="px-3 py-2 text-sm text-muted-foreground">...</span>
        </PaginationItem>
      );
    }
    
    pages.push(
      <PaginationItem key={totalPages}>
        <PaginationLink
          onClick={() => onPageChange(totalPages)}
          isActive={currentPage === totalPages}
        >
          {totalPages}
        </PaginationLink>
      </PaginationItem>
    );
  }

  return (
    <div className={className}>
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
            />
          </PaginationItem>
          
          {pages}
          
          <PaginationItem>
            <PaginationNext
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
