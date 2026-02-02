"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

export function OptimizedSectionWrapper({ 
  children, 
  section 
}: { 
  children: React.ReactNode; 
  section: string;
}) {
  const searchParams = useSearchParams();
  const currentSection = searchParams.get('section') || 'home';
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    if (currentSection !== section) {
      setIsTransitioning(true);
      const timer = setTimeout(() => setIsTransitioning(false), 50);
      return () => clearTimeout(timer);
    }
  }, [currentSection, section]);

  return (
    <div 
      className={`${isTransitioning ? 'opacity-0' : 'opacity-100'} transition-opacity duration-150`}
      style={{ minHeight: '400px' }}
    >
      {children}
    </div>
  );
}
