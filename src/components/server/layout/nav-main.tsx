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
import { useSearchParams } from "next/navigation"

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
    VIP?: boolean
    PARTNER?: boolean
    ADMIN?: boolean
  }
}) {
  const searchParams = useSearchParams();
  const currentSection = searchParams.get('section') || '';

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
                                      asChild
                                      className="cursor-pointer"
                                      isActive={isSubActive}
                                    >
                                      <Link href={`/dashboard?section=${subItem.section}`}>
                                        <span>{subItem.title}</span>
                                      </Link>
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
                asChild
                isActive={isActive}
              >
                <Link href={`/dashboard?section=${item.section}`}>
                  {IconComponent && <IconComponent className="h-4 w-4" />}
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
