"use client";

import React, { useCallback, useEffect, useState, useRef } from "react";
import { NavMain } from "@/components/server/layout/nav-main";

interface SidebarContentProps {
  userId: string | null;
  initialData: {
    navMain: any[];
    socials: any[];
    navShop: any[];
    navProducts: any[];
    navPremium: any[];
    navAdmin: any[];
    navTickets: any[];
    navSecondary: any[];
  };
}

export function SidebarContentClient({ userId, initialData }: SidebarContentProps) {
  const [permissions, setPermissions] = useState<{
    userIsAdmin: boolean;
    userIsVip: boolean;
    userIsPartner: boolean;
    userIsSemiVip: boolean;
  } | null>(null);
  const [ticketItems, setTicketItems] = useState<any[]>([]);
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(true);
  const [isLoadingTickets, setIsLoadingTickets] = useState(!!userId);
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  const fetchingUsernames = useRef<Set<string>>(new Set());

  // Charger les permissions de manière asynchrone
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const response = await fetch('/api/auth/permissions');
        if (response.ok) {
          const data = await response.json();
          const perms = {
            userIsAdmin: data.isAdmin || false,
            userIsVip: data.isVip || false,
            userIsPartner: data.isPartner || false,
            userIsSemiVip: data.isSemiVip || false,
          };
          setPermissions(perms);
        }
      } catch (error) {
        console.error('Error loading permissions:', error);
      } finally {
        setIsLoadingPermissions(false);
      }
    };

    loadPermissions();
  }, []);

  // Charger les tickets et refetch quand on crée une commande ou qu'on marque un ticket comme lu
  const loadTickets = useCallback(async () => {
    if (!userId) {
      setIsLoadingTickets(false);
      return;
    }
    setIsLoadingTickets(true);
    try {
      const response = await fetch('/api/shop/tickets/sidebar');
      if (response.ok) {
        const data = await response.json();
        const tickets = data.tickets || [];
        const initialTickets = tickets.map((ticketGroup: any) => {
          if (ticketGroup.items) {
            return {
              ...ticketGroup,
              items: ticketGroup.items.map((item: any) => ({
                ...item,
                title: item.title,
                originalTitle: item.title,
              }))
            };
          }
          return ticketGroup;
        });
        setTicketItems(initialTickets);
        const allTicketItems = tickets.flatMap((ticketGroup: any) => ticketGroup.items || []);
        const uniqueUserIds = Array.from(new Set<string>(
          allTicketItems
            .filter((item: any) => item.userId && item.userId !== userId)
            .map((item: any) => item.userId)
        ));
        uniqueUserIds.forEach((uid, index) => {
          setTimeout(() => {
            if (fetchingUsernames.current.has(uid)) return;
            fetchingUsernames.current.add(uid);
            fetch(`https://discord-lookup-api-beta-ten.vercel.app/v1/user/${uid}`)
              .then(response => {
                if (!response.ok) {
                  fetchingUsernames.current.delete(uid);
                  return null;
                }
                return response.json();
              })
              .then(data => {
                if (!data) {
                  fetchingUsernames.current.delete(uid);
                  return;
                }
                const username = data.username || data.global_name || `user-${uid.slice(0, 8)}`;
                setUsernames(prev => (prev[uid] ? prev : { ...prev, [uid]: username }));
                fetchingUsernames.current.delete(uid);
              })
              .catch(() => fetchingUsernames.current.delete(uid));
          }, index * 100);
        });
      }
    } catch (error) {
      console.error('Error loading tickets:', error);
    } finally {
      setIsLoadingTickets(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setIsLoadingTickets(false);
      return;
    }

    loadTickets();
  }, [userId, loadTickets]);

  useEffect(() => {
    const onTicketsUpdated = () => {
      if (userId) loadTickets();
    };
    window.addEventListener('tickets-updated', onTicketsUpdated);
    return () => window.removeEventListener('tickets-updated', onTicketsUpdated);
  }, [userId, loadTickets]);

  // Mettre à jour les titres des tickets quand les usernames sont chargés
  useEffect(() => {
    if (Object.keys(usernames).length === 0) return;
    
    setTicketItems(prevTickets => {
      return prevTickets.map(ticketGroup => {
        if (ticketGroup.items) {
          return {
            ...ticketGroup,
            items: ticketGroup.items.map((item: any) => {
              if (item.userId && usernames[item.userId]) {
                const username = usernames[item.userId];
                const ticketNumber = item.ticketNumber || 1;
                return {
                  ...item,
                  title: `ticket-${username}-${ticketNumber}`
                };
              }
              return item;
            })
          };
        }
        return ticketGroup;
      });
    });
  }, [usernames]);

  return (
    <>
      {!isLoadingPermissions && permissions && (
        <>
          {(permissions.userIsAdmin || permissions.userIsPartner) && (
            <NavMain 
              items={initialData.navProducts} 
              permissions={{
                ADMIN: permissions.userIsAdmin,
                PARTNER: permissions.userIsPartner || permissions.userIsAdmin
              }}
            />
          )}
          
          {(permissions.userIsSemiVip || permissions.userIsVip || permissions.userIsPartner || permissions.userIsAdmin) && (
            <NavMain 
              items={initialData.navPremium} 
              permissions={{
                SEMI_VIP: permissions.userIsSemiVip || permissions.userIsVip || permissions.userIsPartner || permissions.userIsAdmin,
                VIP: permissions.userIsVip || permissions.userIsPartner || permissions.userIsAdmin,
                PARTNER: permissions.userIsPartner || permissions.userIsAdmin,
                ADMIN: permissions.userIsAdmin
              }}
            />
          )}
          
          {permissions.userIsAdmin && <NavMain items={initialData.navAdmin} />}
        </>
      )}
      
      {!isLoadingTickets && userId && ticketItems.length > 0 && (
        <NavMain items={ticketItems} />
      )}
    </>
  );
}
