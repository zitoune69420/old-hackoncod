import { getOrderById, getTicketMessages } from "@/lib/database-shop";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { TicketChatClient } from "./ticket-chat-client";

export default async function TicketChatPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const session = await auth();
  
  if (!session?.user?.id) {
    redirect('/dashboard');
  }
  
  const order = await getOrderById(orderId);
  
  if (!order || order.user_id !== session.user.id) {
    notFound();
  }
  
  // Vérifier que la commande est payée ou plus
  if (!['paid', 'in_progress', 'waiting_client', 'completed'].includes(order.status)) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <p className="text-muted-foreground">
            Cette commande doit être payée pour accéder au chat.
          </p>
        </div>
      </div>
    );
  }
  
  const messages = await getTicketMessages(orderId);
  
  return (
    <div className="container mx-auto py-8">
      <TicketChatClient order={order} initialMessages={messages} userId={session.user.id} />
    </div>
  );
}

