"use client"

import { ChevronRight } from "lucide-react"
import { useSound } from "@/hooks/use-sound"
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
    BarChart3,
    ShoppingBag,
    Ticket,
    Archive
} from "lucide-react"
import { useSearchParams, useRouter } from "next/navigation"
import { startTransition } from "react"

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
import { Badge } from "@/components/ui/badge"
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
    ShoppingBag,
    Ticket,
    Archive,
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
    badge?: number
    items?: {
      title: string
      section: string
      requiredRole?: string
      badge?: number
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
  const playSound = useSound();
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentSection = searchParams.get('section') || '';
  const currentOrderId = searchParams.get('orderId') || '';
  
  const handleSectionChange = (section: string) => {
    playSound("click");
    startTransition(() => {
      router.replace(`/dashboard?section=${section}`, { scroll: false });
    });
  };

  const handlePrefetch = (section: string, orderId?: string | null, isArchivedTicket?: boolean) => {
    const url = orderId
      ? isArchivedTicket
        ? `/dashboard?section=tickets-archived-${orderId}`
        : `/dashboard?section=tickets&orderId=${orderId}`
      : `/dashboard?section=${section}`;
    router.prefetch(url);
  };

  return (
    <SidebarGroup className={className}>
      {title && <SidebarGroupLabel>{title}</SidebarGroupLabel>}
      <SidebarMenu>
        {items.map((item) => {
          const IconComponent = item.icon ? iconMap[item.icon as keyof typeof iconMap] : null;
          const isActive = currentSection === item.section;
          
          if (item.items && item.items.length > 0) {
            // Filtrer les items selon les permissions
            const filteredItems = item.items.filter((subItem) => {
              // Si pas de rôle requis, afficher l'item
              if (!subItem.requiredRole) return true;
              // Si permissions fournies, vérifier le rôle
              if (permissions) {
                const hasPermission = permissions[subItem.requiredRole as keyof typeof permissions] || false;
                return hasPermission;
              }
              // Par défaut, afficher l'item
              return true;
            });

            // Ne pas afficher la section si aucun item n'est visible après filtrage
            if (filteredItems.length === 0) {
              // do nothing
              return null;
            }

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
                      onClick={() => playSound("click")}
                    >
                      {IconComponent && <IconComponent className="h-4 w-4" />}
                      <span>{item.title}</span>
                      <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {filteredItems
                              .map((subItem) => {
                                // Extraire l'orderId du section pour les tickets (format: tickets-{orderId} ou tickets-archived-{orderId})
                                let orderId: string | null = null;
                                let isArchivedTicket = false;
                                
                                if (subItem.section.startsWith('tickets-archived-')) {
                                  orderId = subItem.section.replace('tickets-archived-', '');
                                  isArchivedTicket = true;
                                } else if (subItem.section.startsWith('tickets-') && subItem.section !== 'tickets' && subItem.section !== 'tickets-archived') {
                                  orderId = subItem.section.replace('tickets-', '');
                                }
                                
                                // Pour les tickets, vérifier si on est sur ce ticket spécifique
                                const isSubActive = orderId 
                                  ? (currentSection === subItem.section || (currentSection === 'tickets' && currentOrderId === orderId))
                                  : (currentSection === subItem.section);
                                
                                return (
                                  <SidebarMenuSubItem key={subItem.section}>
                                    <SidebarMenuSubButton
                                      className="cursor-pointer"
                                      isActive={isSubActive}
                                      onMouseEnter={() => handlePrefetch(subItem.section, orderId, isArchivedTicket)}
                                      onClick={() => {
                                        const url = orderId 
                                          ? (isArchivedTicket 
                                              ? `/dashboard?section=tickets-archived-${orderId}`
                                              : `/dashboard?section=tickets&orderId=${orderId}`)
                                          : `/dashboard?section=${subItem.section}`;
                                        playSound("click");
                                        startTransition(() => {
                                          router.replace(url, { scroll: false });
                                        });
                                      }}
                                    >
                                      <span>{subItem.title}</span>
                                      {subItem.badge !== undefined && subItem.badge > 0 && (
                                        <Badge variant="destructive" className="ml-auto h-5 px-1.5 text-xs">
                                          {subItem.badge}
                                        </Badge>
                                      )}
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
                onMouseEnter={() => handlePrefetch(item.section)}
                onClick={() => handleSectionChange(item.section)}
              >
                {IconComponent && <IconComponent className="h-4 w-4" />}
                <span>{item.title}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <Badge variant="destructive" className="ml-auto">
                    {item.badge}
                  </Badge>
                )}
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
