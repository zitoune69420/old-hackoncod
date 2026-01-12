import { getUserTickets, getOrderById, getTicketMessages } from "@/lib/database-shop";
import { auth } from "@/auth";
import { TicketsArchivedClient } from "./tickets-archived-client";
import { hasRole } from "@/lib/roles";
import { DISCORD_ROLES } from "@/lib/config/roles";
import { notFound } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { getTranslations } from "@/lib/i18n";

interface TicketsArchivedProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

export async function TicketsArchived({ searchParams }: TicketsArchivedProps) {
  const session = await auth();
  const t = await getTranslations("tickets");
  
  if (!session?.user?.id) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">{t("archivedTitle")}</h1>
          <p className="text-muted-foreground">
            {t("archivedDescription")}
          </p>
        </div>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Vous devez être connecté pour voir les tickets archivés.</p>
        </div>
      </div>
    );
  }

  const [isAdmin, isPartner] = await Promise.all([
    hasRole(DISCORD_ROLES.ADMIN),
    hasRole(DISCORD_ROLES.PARTNER)
  ]);

  // Seuls les admins et partenaires peuvent voir les tickets archivés
  if (!isAdmin && !isPartner) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            Vous n&apos;avez pas accès aux tickets archivés.
          </p>
        </div>
      </div>
    );
  }

  // Extraire l'orderId depuis la section si c'est un ticket archivé individuel (format: tickets-archived-{orderId})
  const section = searchParams?.section;
  let selectedOrderId: string | undefined = undefined;
  if (typeof section === 'string' && section.startsWith('tickets-archived-')) {
    selectedOrderId = section.replace('tickets-archived-', '');
  }
  
  // Récupérer tous les tickets archivés
  const tickets = await getUserTickets(session.user.id, true, true);
  
  // Si un ticket est sélectionné, récupérer ses détails
  let selectedOrder = undefined;
  let selectedMessages: any[] = [];
  let selectedGameName: string | undefined = undefined;
  
  if (selectedOrderId) {
    selectedOrder = await getOrderById(selectedOrderId);
    
    if (!selectedOrder) {
      notFound();
    }

    // Vérifier que c'est bien un ticket archivé
    if (!selectedOrder.archived) {
      return (
        <div className="space-y-6">
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              Ce ticket n&apos;est pas archivé.
            </p>
          </div>
        </div>
      );
    }

    selectedMessages = await getTicketMessages(selectedOrderId);
    
    // Récupérer le nom du jeu si game_id est présent
    if (selectedOrder.pre_order_data?.game_id) {
      try {
        const supabase = getSupabaseClient();
        const { data: gameData } = await supabase
          .from('game')
          .select('title')
          .eq('id', selectedOrder.pre_order_data.game_id)
          .single();
        if (gameData) {
          selectedGameName = gameData.title;
        }
      } catch (error) {
        // Ignorer l'erreur, on garde undefined
      }
    }
  }
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("archivedTitle")}</h1>
        <p className="text-muted-foreground">
          {t("archivedDescription")}
        </p>
      </div>
      <TicketsArchivedClient 
        tickets={tickets}
        selectedOrderId={selectedOrderId}
        selectedOrder={selectedOrder}
        selectedMessages={selectedMessages}
        userId={session.user.id}
        isAdmin={isAdmin}
        isPartner={isPartner}
        username={session.user.name || undefined}
        userEmail={session.user.email || undefined}
        gameName={selectedGameName}
        userAvatar={session.user.image || undefined}
      />
    </div>
  );
}

