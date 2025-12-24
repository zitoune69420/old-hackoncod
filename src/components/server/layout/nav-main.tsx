"use client"

import { ChevronRight } from "lucide-react"
import { 
    Code, 
    Joystick, 
    Ellipsis, 
    Clapperboard, 
    Star, 
    FileText, 
    ShoppingCart, 
    Users, 
    Percent, 
    Send, 
    List, 
    ShieldAlert, 
    Settings, 
    BadgeInfo,
    Crown,
    Folder,
    BarChart3
} from "lucide-react"
import { useSearchParams, useRouter } from "next/navigation"
import { useCallback, useRef } from "react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import Link from "next/link"

const iconMap = {
    Code,
    Joystick,
    Ellipsis,
    Clapperboard,
    Star,
    FileText,
    ShoppingCart,
    Users,
    Percent,
    Send,
    List,
    ShieldAlert,
    Settings,
    BadgeInfo,
    Crown,
    Folder,
    BarChart3,
}

export function NavMain({
  items,
  title,
  className,
  permissions,
}: {
  items: {
    title: string
    section: string
    icon?: string
    items?: {
      title: string
      section: string
      requiredRole?: string
    }[]
  }[]
  className?: string
  title?: string
  permissions?: {
    SEMI_VIP?: boolean
    VIP?: boolean
    PARTNER?: boolean
    ADMIN?: boolean
  }
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentSection = searchParams.get('section') || '';
  const lastClickTime = useRef<number>(0);
  const DEBOUNCE_DELAY = 500; // 500ms de délai entre les clics

  const handleNavigation = useCallback((section: string) => {
    const now = Date.now();
    if (now - lastClickTime.current < DEBOUNCE_DELAY) {
      return; // Ignorer les clics trop rapides
    }
    lastClickTime.current = now;
    router.push(`/dashboard?section=${section}`);
  }, [router]);

  return (
    <SidebarGroup className={className}>
      {title && <SidebarGroupLabel>{title}</SidebarGroupLabel>}
      <SidebarMenu>
        {items.map((item) => {
          const IconComponent = item.icon ? iconMap[item.icon as keyof typeof iconMap] : null;
          const isActive = currentSection === item.section;
          
          if (item.items && item.items.length > 0) {
            return (
              <Collapsible
                key={item.title}
                asChild
                defaultOpen={true}
                className="group/collapsible"
              >
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton 
                      tooltip={item.title}
                      className="cursor-pointer"
                      isActive={isActive}
                    >
                      {IconComponent && <IconComponent className="h-4 w-4" />}
                      <span>{item.title}</span>
                      <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {item.items
                              .filter((subItem) => {
                                // Si pas de rôle requis, afficher l'item
                                if (!subItem.requiredRole) return true;
                                // Si permissions fournies, vérifier le rôle
                                if (permissions) {
                                  return permissions[subItem.requiredRole as keyof typeof permissions] || false;
                                }
                                // Par défaut, afficher l'item
                                return true;
                              })
                              .map((subItem) => {
                                const isSubActive = currentSection === subItem.section;
                                return (
                                  <SidebarMenuSubItem key={subItem.title}>
                                    <SidebarMenuSubButton
                                      className="cursor-pointer"
                                      isActive={isSubActive}
                                      onClick={() => handleNavigation(subItem.section)}
                                    >
                                      <span>{subItem.title}</span>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                );
                              })}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
            );
          }
          
          return (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton 
                className="cursor-pointer"
                tooltip={item.title}
                isActive={isActive}
                onClick={() => handleNavigation(item.section)}
              >
                {IconComponent && <IconComponent className="h-4 w-4" />}
                <span>{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
