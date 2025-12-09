import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

export type SectionType = 
  | 'cheats' 
  | 'games' 
  | 'misc' 
  | 'videos' 
  | 'reviews' 
  | 'forum' 
  | 'account' 
  | 'help' 
  | 'vip'
  | 'admin-cheats' 
  | 'admin-games' 
  | 'admin-videos' 
  | 'admin-reviews'
  | 'admin-files'
  | 'admin-logs'
  | 'admin-blacklist'
  | 'admin-messenger'
  | 'partners-messages'
  | 'products-purchases'
  | 'products-sales'
  | 'members-management';

export const useNavigation = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const currentSection = (searchParams.get('section') || 'cheats') as SectionType;
  
  const navigateToSection = useCallback((section: SectionType) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('section', section);
    router.push(`/dashboard?${params.toString()}`);
  }, [router, searchParams]);
  
  const isActiveSection = useCallback((section: SectionType) => {
    return currentSection === section;
  }, [currentSection]);
  
  return {
    currentSection,
    navigateToSection,
    isActiveSection
  };
}; 