"use client";

import React, { useEffect, useState, useRef } from "react";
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

  // Charger les tickets de manière asynchrone (seulement si userId existe)
  useEffect(() => {
    if (!userId) {
      setIsLoadingTickets(false);
      return;
    }

    const loadTickets = async () => {
      try {
        const response = await fetch('/api/shop/tickets/sidebar');
        if (response.ok) {
          const data = await response.json();
          const tickets = data.tickets || [];
          
          // Initialiser les tickets avec les titres de base
          const initialTickets = tickets.map((ticketGroup: any) => {
            if (ticketGroup.items) {
              return {
                ...ticketGroup,
                items: ticketGroup.items.map((item: any) => ({
                  ...item,
                  title: item.title, // Garder le titre initial (ticket-{number})
                  originalTitle: item.title, // Sauvegarder le titre original
                }))
              };
            }
            return ticketGroup;
          });
          
          setTicketItems(initialTickets);
          setIsLoadingTickets(false);
          
          // Charger les usernames Discord progressivement
          const allTicketItems = tickets.flatMap((ticketGroup: any) => ticketGroup.items || []);
          const uniqueUserIds = Array.from(new Set<string>(
            allTicketItems
              .filter((item: any) => item.userId && item.userId !== userId)
              .map((item: any) => item.userId)
          ));
          
          // Charger les usernames progressivement
          uniqueUserIds.forEach((uid, index) => {
            setTimeout(() => {
              // Vérifier si on est déjà en train de charger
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
                  setUsernames(prev => {
                    // Vérifier si on a déjà le username pour éviter les doublons
                    if (prev[uid]) return prev;
                    return {
                      ...prev,
                      [uid]: username
                    };
                  });
                  
                  fetchingUsernames.current.delete(uid);
                })
                .catch(error => {
                  console.error(`Error fetching username for ${uid}:`, error);
                  fetchingUsernames.current.delete(uid);
                });
            }, index * 100); // Délai de 100ms entre chaque requête
          });
        }
      } catch (error) {
        console.error('Error loading tickets:', error);
        setIsLoadingTickets(false);
      }
    };

    loadTickets();
  }, [userId]);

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
