"use client";

import { Order } from "@/types/shop";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface PaymentClientProps {
  order: Order;
}

export function PaymentClient({ order }: PaymentClientProps) {
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePayment = async () => {
    setIsProcessing(true);

    try {
      // Simuler un paiement - À remplacer par un vrai système de paiement (Stripe, etc.)
      const response = await fetch(`/api/shop/payment/${order.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors du paiement');
      }

      toast.success("Paiement effectué avec succès");
      router.push(`/dashboard/tickets/${order.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors du paiement');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Paiement</h1>
        <p className="text-muted-foreground">
          Finalisez votre paiement pour confirmer votre commande
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Récapitulatif de la commande</CardTitle>
          <CardDescription>Commande #{order.id.slice(0, 8)}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between">
            <span>Produit</span>
            <span className="font-medium">{order.product?.name || 'Produit'}</span>
          </div>
          <div className="flex justify-between">
            <span>Type</span>
            <span className="capitalize">{order.product_type}</span>
          </div>
          <div className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span>{order.price}€</span>
          </div>
          <Button 
            onClick={handlePayment} 
            disabled={isProcessing}
            className="w-full"
            size="lg"
          >
            {isProcessing ? 'Traitement du paiement...' : 'Payer maintenant'}
          </Button>
          <p className="text-sm text-muted-foreground text-center">
            En cliquant sur &quot;Payer maintenant&quot;, vous confirmez votre achat.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

