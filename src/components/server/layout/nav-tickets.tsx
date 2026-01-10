"use client"

import { Ticket } from "lucide-react"
import { useSearchParams, useRouter } from "next/navigation"
import { useCallback, useRef } from "react"

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { Badge } from "@/components/ui/badge"

interface NavTicketsProps {
  tickets: Array<{
    order: {
      id: string;
      user_id: string;
    };
    unread_count?: number;
  }>;
  usernames: Record<string, string>;
  currentUserId: string;
  title: string;
}

export function NavTickets({ tickets, usernames, currentUserId, title }: NavTicketsProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentOrderId = searchParams.get('orderId') || '';
  const lastClickTime = useRef<number>(0);
  const DEBOUNCE_DELAY = 500;

  const handleNavigation = useCallback((orderId: string) => {
    const now = Date.now();
    if (now - lastClickTime.current < DEBOUNCE_DELAY) {
      return;
    }
    lastClickTime.current = now;
    router.push(`/dashboard?section=tickets&orderId=${orderId}`);
  }, [router]);

  if (tickets.length === 0) {
    return null;
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{title}</SidebarGroupLabel>
      <SidebarMenu>
        {tickets.map((ticket) => {
          const ticketUsername = ticket.order.user_id === currentUserId
            ? usernames[currentUserId] || 'utilisateur'
            : usernames[ticket.order.user_id] || 'utilisateur';
          
          const ticketName = `ticket-${ticketUsername}`;
          const isActive = currentOrderId === ticket.order.id;

          return (
            <SidebarMenuItem key={ticket.order.id}>
              <SidebarMenuButton 
                className="cursor-pointer"
                tooltip={ticketName}
                isActive={isActive}
                onClick={() => handleNavigation(ticket.order.id)}
              >
                <Ticket className="h-4 w-4" />
                <span className="truncate">{ticketName}</span>
                {ticket.unread_count && ticket.unread_count > 0 && (
                  <Badge variant="destructive" className="ml-auto h-5 px-1.5 text-xs">
                    {ticket.unread_count}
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

