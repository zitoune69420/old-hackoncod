import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserTickets } from "@/lib/database-shop";
import { hasRole } from "@/lib/roles";
import { DISCORD_ROLES } from "@/lib/config/roles";
import { getTranslations } from "@/lib/i18n";

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json({ tickets: [] });
    }

    const [userIsAdmin, userIsPartner, t] = await Promise.all([
      hasRole(DISCORD_ROLES.ADMIN),
      hasRole(DISCORD_ROLES.PARTNER),
      getTranslations("sidebar"),
    ]);

    const isAdminOrPartner = userIsAdmin || userIsPartner;

    // Récupérer les tickets de manière optimisée
    const userTickets = await getUserTickets(userId, isAdminOrPartner, false);
    const allTicketsForAdmin = isAdminOrPartner 
      ? await getUserTickets(userId, isAdminOrPartner, true) 
      : [];
    const archivedTickets = isAdminOrPartner 
      ? allTicketsForAdmin.filter(ticket => ticket.order.archived === true)
      : [];

    // Transformer les tickets en items pour la navigation
    // On inclut le user_id pour charger les usernames Discord progressivement côté client
    const ticketItems = userTickets.map(ticket => {
      const ticketNumber = ticket.order.ticket_number || 1;
      const ticketName = `ticket-${ticketNumber}`;
      
      return {
        title: ticketName,
        section: `tickets-${ticket.order.id}`,
        badge: ticket.unread_count && ticket.unread_count > 0 ? ticket.unread_count : undefined,
        userId: ticket.order.user_id, // Inclure le user_id pour charger le username Discord
        ticketNumber: ticketNumber
      };
    });

    const archivedTicketItems = isAdminOrPartner
      ? archivedTickets.map(ticket => {
          const ticketNumber = ticket.order.ticket_number || 1;
          const ticketName = `ticket-${ticketNumber}`;
          
          return {
            title: ticketName,
            section: `tickets-archived-${ticket.order.id}`,
            badge: undefined,
            userId: ticket.order.user_id, // Inclure le user_id pour charger le username Discord
            ticketNumber: ticketNumber
          };
        })
      : [];

    // Construire la structure de navigation
    const navTickets = (ticketItems.length > 0 || archivedTicketItems.length > 0 || isAdminOrPartner) ? [
      {
        title: t("tickets"),
        section: "tickets",
        icon: "Ticket",
        items: [
          ...(isAdminOrPartner ? [{
            title: t("archivedTickets") || "Archives",
            section: "tickets-archived",
          }] : []),
          ...ticketItems,
          ...archivedTicketItems
        ]
      }
    ] : [];

    return NextResponse.json({ tickets: navTickets });
  } catch (error) {
    console.error('Error loading tickets for sidebar:', error);
    return NextResponse.json({ tickets: [] });
  }
}
