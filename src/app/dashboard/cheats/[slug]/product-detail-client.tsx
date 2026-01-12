"use client";

import { ShopCheat, ShopService, ShopAccount } from "@/types/shop";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface ProductDetailClientProps {
  product: ShopCheat | ShopService | ShopAccount;
  productType: 'cheat' | 'service' | 'account';
  userId: string | null;
}

export function ProductDetailClient({ product, productType, userId }: ProductDetailClientProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Fonction helper pour obtenir le prix selon le type de produit
  const getProductPrice = (): number => {
    if (productType === 'account' && 'price' in product) {
      return product.price;
    } else if ((productType === 'cheat' || productType === 'service') && 'prices' in product && product.prices && product.prices.length > 0) {
      return Math.min(...product.prices.map(p => p.price));
    }
    return 0;
  };
  
  // Form data selon le type de produit
  const getInitialFormData = (): { game_id?: string; platform?: string; service_type?: string; details?: string; account_type?: string; notes: string } => {
    if (productType === 'cheat') {
      return { game_id: '', platform: '', notes: '' };
    } else if (productType === 'service') {
      return { service_type: '', details: '', notes: '' };
    } else if (productType === 'account') {
      return { account_type: '', notes: '' };
    }
    return { notes: '' };
  };
  
  const [formData, setFormData] = useState<{ game_id?: string; platform?: string; service_type?: string; details?: string; account_type?: string; notes: string }>(getInitialFormData());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userId) {
      toast.error("Vous devez être connecté pour acheter");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/shop/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: product.id,
          productType,
          price: getProductPrice(),
          preOrderData: formData,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors de la création de la commande');
      }

      toast.success("Commande créée avec succès");
      router.push(`/dashboard/payment/${data.orderId}`);
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de la création de la commande');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
        <p className="text-muted-foreground">{product.description}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Informations du produit</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Prix</Label>
              <p className="text-2xl font-bold">{getProductPrice()}€</p>
            </div>
            <div>
              <Label>Type</Label>
              <p className="capitalize">{productType}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Formulaire de pré-commande</CardTitle>
            <CardDescription>
              Remplissez les informations nécessaires pour votre commande
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {productType === 'cheat' && (
                <>
                  <div>
                    <Label htmlFor="game_id">ID du jeu</Label>
                    <Input
                      id="game_id"
                      value={formData.game_id || ''}
                      onChange={(e) => setFormData({ ...formData, game_id: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="platform">Plateforme</Label>
                    <Input
                      id="platform"
                      value={formData.platform || ''}
                      onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                      required
                    />
                  </div>
                </>
              )}
              {productType === 'service' && (
                <>
                  <div>
                    <Label htmlFor="service_type">Type de service</Label>
                    <Input
                      id="service_type"
                      value={formData.service_type || ''}
                      onChange={(e) => setFormData({ ...formData, service_type: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="details">Détails</Label>
                    <Textarea
                      id="details"
                      value={formData.details || ''}
                      onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                      rows={3}
                      required
                    />
                  </div>
                </>
              )}
              {productType === 'account' && (
                <div>
                  <Label htmlFor="account_type">Type de compte</Label>
                  <Input
                    id="account_type"
                    value={formData.account_type || ''}
                    onChange={(e) => setFormData({ ...formData, account_type: e.target.value })}
                    required
                  />
                </div>
              )}
              <div>
                <Label htmlFor="notes">Notes (optionnel)</Label>
                <Textarea
                  id="notes"
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                />
              </div>
              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? 'Traitement...' : 'Acheter'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

