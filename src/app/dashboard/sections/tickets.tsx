import { getUserTickets, getOrderById, getTicketMessages } from "@/lib/database-shop";
import { auth } from "@/auth";
import { TicketsClient } from "./tickets-client";
import { hasRole } from "@/lib/roles";
import { DISCORD_ROLES } from "@/lib/config/roles";
import { notFound } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { getTranslations } from "@/lib/i18n";

interface TicketsProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

export async function Tickets({ searchParams }: TicketsProps) {
  const session = await auth();
  const t = await getTranslations("tickets");
  
  if (!session?.user?.id) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Vous devez être connecté pour voir vos tickets.</p>
        </div>
      </div>
    );
  }

  const [isAdmin, isPartner] = await Promise.all([
    hasRole(DISCORD_ROLES.ADMIN),
    hasRole(DISCORD_ROLES.PARTNER)
  ]);

  // Vérifier si on affiche les tickets archivés
  const section = searchParams?.section;
  const isArchivedSection = section === 'tickets-archived' || (typeof section === 'string' && section.startsWith('tickets-archived-'));

  // Si un orderId est présent dans les paramètres, afficher le chat
  // Extraire l'orderId depuis la section si c'est un ticket archivé (format: tickets-archived-{orderId})
  let orderId: string | undefined = undefined;
  if (typeof section === 'string' && section.startsWith('tickets-archived-')) {
    orderId = section.replace('tickets-archived-', '');
  } else if (searchParams?.orderId && typeof searchParams.orderId === 'string') {
    orderId = searchParams.orderId;
  }
  
  if (orderId) {
    const order = await getOrderById(orderId);
    
    if (!order) {
      notFound();
    }

    // Vérifier les permissions : utilisateur qui a créé le ticket, admin ou partenaire
    const canAccess = order.user_id === session.user.id || isAdmin || isPartner;
    
    if (!canAccess) {
      return (
        <div className="space-y-6">
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              Vous n&apos;avez pas accès à ce ticket.
            </p>
          </div>
        </div>
      );
    }

    // Bloquer l'affichage du ticket archivé côté client (seuls admin/partner peuvent voir)
    if (order.archived && !isAdmin && !isPartner) {
      return (
        <div className="space-y-6">
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              {t("ticketArchivedAccessDenied")}
            </p>
          </div>
        </div>
      );
    }

    // Vérifier que la commande est payée ou plus
    if (!['paid', 'in_progress', 'waiting_client', 'completed'].includes(order.status)) {
      return (
        <div className="space-y-6">
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              Cette commande doit être payée pour accéder au chat.
            </p>
          </div>
        </div>
      );
    }

    const messages = await getTicketMessages(orderId);
    // Récupérer tous les tickets pour afficher la liste à gauche (archivés ou non selon le ticket sélectionné)
    const isOrderArchived = order.archived || false;
    const tickets = await getUserTickets(session.user.id, isAdmin || isPartner, isOrderArchived);
    
    // Récupérer le nom du jeu si game_id est présent
    let gameName: string | undefined = undefined;
    if (order.pre_order_data?.game_id) {
      try {
        const supabase = getSupabaseClient();
        const { data: gameData } = await supabase
          .from('game')
          .select('title')
          .eq('id', order.pre_order_data.game_id)
          .single();
        if (gameData) {
          gameName = gameData.title;
        }
      } catch (error) {
        // Ignorer l'erreur, on garde undefined
      }
    }

    // Récupérer les infos Discord du client qui a fait la commande (order.user_id)
    let orderClientUsername: string | undefined = undefined;
    let orderClientAvatar: string | undefined = undefined;
    if (order.user_id) {
      try {
        const res = await fetch(
          `https://discord-lookup-api-beta-ten.vercel.app/v1/user/${order.user_id}`,
          { next: { revalidate: 60 } }
        );
        if (res.ok) {
          const data = await res.json();
          orderClientUsername = data.username || data.global_name || undefined;
          if (data.avatar) {
            const hash = data.avatar;
            const ext = hash.startsWith("a_") ? "gif" : "png";
            orderClientAvatar = `https://cdn.discordapp.com/avatars/${order.user_id}/${hash}.${ext}`;
          }
        }
      } catch (error) {
        // Ignorer, on affichera N/A ou l'ID
      }
    }
    
    return (
      <TicketsClient 
        tickets={tickets} 
        selectedOrderId={orderId}
        order={order}
        initialMessages={messages}
        userId={session.user.id}
        isAdmin={isAdmin}
        isPartner={isPartner}
        username={session.user.name || undefined}
        userEmail={session.user.email || undefined}
        gameName={gameName}
        userAvatar={session.user.image || undefined}
        orderClientUsername={orderClientUsername}
        orderClientAvatar={orderClientAvatar}
        isArchived={isOrderArchived}
      />
    );
  }
  
  // Sinon, afficher la liste des tickets (archivés ou non selon la section)
  const tickets = await getUserTickets(session.user.id, isAdmin || isPartner, isArchivedSection);
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {isArchivedSection ? t("archivedTitle") : t("title")}
        </h1>
        <p className="text-muted-foreground">
          {isArchivedSection 
            ? t("archivedDescription")
            : t("description")}
        </p>
      </div>
      <TicketsClient 
        tickets={tickets} 
        userId={session.user.id}
        isAdmin={isAdmin}
        isPartner={isPartner}
        username={session.user.name || undefined}
        userEmail={session.user.email || undefined}
        userAvatar={session.user.image || undefined}
        isArchived={isArchivedSection}
      />
    </div>
  );
}

