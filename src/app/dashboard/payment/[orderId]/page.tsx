import { getOrderById } from "@/lib/database-shop";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { PaymentClient } from "./payment-client";

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const session = await auth();
  const order = await getOrderById(orderId);
  
  if (!order || !session?.user?.id || order.user_id !== session.user.id) {
    notFound();
  }
  
  if (order.status !== 'waiting_payment') {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <p className="text-muted-foreground">
            Cette commande a déjà été traitée.
          </p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-8">
      <PaymentClient order={order} />
    </div>
  );
}

