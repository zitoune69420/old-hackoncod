"use client";

import { ShopAccount } from "@/types/shop";
import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { getShopImageUrl, cleanExpiredImageCache } from "@/lib/shop-utils";
import { Paypal } from "@/components/ui/svgs/paypal";
import Image from "next/image";
import { Checkbox } from "@/components/ui/checkbox";
import { useTranslations } from "@/hooks/use-translations";
import { useTheme } from "next-themes";

interface ShopAccountsClientProps {
  products: ShopAccount[];
  userId: string | null;
}

type Step = 'preorder' | 'payment' | 'confirmation' | 'chat';

const PAYMENT_ACCOUNTS = {
  PayPal: '@FabianTreck',
  Revolut: '@omegazon'
};

const PAYMENT_METHODS = [
  { 
    id: 'PayPal', 
    name: 'PayPal', 
    color: 'bg-[#0070BA] hover:bg-[#005EA6] text-white border-0', 
    icon: 'paypal'
  },
  { 
    id: 'Revolut', 
    name: 'Revolut', 
    color: 'bg-white hover:bg-gray-50 border-2 border-gray-300 text-gray-900', 
    icon: 'revolut'
  }
];

export function ShopAccountsClient({ products, userId }: ShopAccountsClientProps) {
  const router = useRouter();
  const { theme } = useTheme();
  const t = useTranslations("shop.accounts");
  const [selectedProduct, setSelectedProduct] = useState<ShopAccount | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({ notes: '' });
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [currentStep, setCurrentStep] = useState<Step>('preorder');
  const [showProductInfo, setShowProductInfo] = useState(true);
  const [paymentData, setPaymentData] = useState({
    payment_method: '',
    sender_first_name: '',
    sender_last_name: '',
    sender_account: ''
  });
  const [confirmPaymentSent, setConfirmPaymentSent] = useState(false);
  const [confirmPriceMayVary, setConfirmPriceMayVary] = useState(false);

  const successSoundRef = useRef<HTMLAudioElement | null>(null);
  const errorSoundRef = useRef<HTMLAudioElement | null>(null);
  const warningSoundRef = useRef<HTMLAudioElement | null>(null);
  const clickSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    successSoundRef.current = new Audio("/audio/success_sound.mp3");
    errorSoundRef.current = new Audio("/audio/fail_warning.mp3");
    warningSoundRef.current = new Audio("/audio/warning_sound.mp3");
    clickSoundRef.current = new Audio("/audio/click_button.mp3");
    const audios = [
      successSoundRef.current,
      errorSoundRef.current,
      warningSoundRef.current,
      clickSoundRef.current,
    ];
    audios.forEach((a) => { if (a) a.volume = 0.7; });
    return () => audios.forEach((a) => { if (a) a.pause(); });
  }, []);

  const playSound = useCallback((type: "success" | "error" | "warning" | "click") => {
    const audio =
      type === "success" ? successSoundRef.current
      : type === "error" ? errorSoundRef.current
      : type === "warning" ? warningSoundRef.current
      : clickSoundRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {}
  }, []);

  // Nettoyer le cache expiré au chargement
  useEffect(() => {
    cleanExpiredImageCache();
  }, []);

  // Charger les URLs signées des images
  useEffect(() => {
    const loadImageUrls = async () => {
      const urls: Record<string, string> = {};
      await Promise.all(
        products.map(async (product) => {
          if (product.image) {
            const url = await getShopImageUrl(product.image);
            if (url) {
              urls[product.id] = url;
            }
          }
        })
      );
      setImageUrls(urls);
    };
    if (products.length > 0) {
      loadImageUrls();
    }
  }, [products]);

  if (products.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{t("noAccountsFound") || "Aucun compte disponible pour le moment."}</p>
      </div>
    );
  }

  const handleProductClick = (product: ShopAccount) => {
    playSound("click");
    setSelectedProduct(product);
    setCurrentStep('preorder');
    setShowProductInfo(true);
    setFormData({ 
      notes: ''
    });
    setPaymentData({
      payment_method: '',
      sender_first_name: '',
      sender_last_name: '',
      sender_account: ''
    });
    setConfirmPaymentSent(false);
    setConfirmPriceMayVary(false);
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playSound("click");
    if (!userId) {
      toast.error(t("mustBeLoggedIn") || "Vous devez être connecté pour acheter");
      playSound("error");
      return;
    }

    if (!selectedProduct) return;

    setShowProductInfo(false);
    setCurrentStep('payment');
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playSound("click");
    setCurrentStep('confirmation');
  };

  const handleConfirmationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playSound("click");
    if (!userId) {
      toast.error(t("mustBeLoggedIn") || "Vous devez être connecté pour acheter");
      playSound("error");
      return;
    }

    if (!selectedProduct) {
      toast.error(t("productNotFound") || "Produit introuvable");
      playSound("error");
      return;
    }

    if (!confirmPaymentSent) {
      toast.error(t("confirmPaymentSent") || "Veuillez confirmer l'envoi du paiement");
      playSound("error");
      return;
    }

    if (!confirmPriceMayVary) {
      toast.error(t("confirmPriceMayVary") || "Veuillez confirmer que vous comprenez que le prix peut varier");
      playSound("error");
      return;
    }

    setIsSubmitting(true);

    try {
      // Créer la commande avec toutes les données
      const response = await fetch('/api/shop/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: selectedProduct.id,
          productType: 'account',
          price: selectedProduct.price,
          preOrderData: {
            notes: formData.notes,
            payment: {
              payment_method: paymentData.payment_method,
              sender_first_name: paymentData.sender_first_name,
              sender_last_name: paymentData.sender_last_name,
              sender_account: paymentData.sender_account,
            },
            payment_confirmed: confirmPaymentSent,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || t("errorCreatingOrder") || 'Erreur lors de la création de la commande');
      }

      // Enregistrer les informations de paiement et mettre à jour le statut à "paid"
      await fetch(`/api/shop/payment/${data.orderId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentMethod: paymentData.payment_method,
          senderFirstName: paymentData.sender_first_name,
          senderLastName: paymentData.sender_last_name,
          senderAccount: paymentData.sender_account,
        }),
      });

      toast.success(t("orderCreated") || "Commande créée avec succès");
      toast.loading(t("loadingTicket") || "Chargement du ticket...", { id: "ticket-loading" });
      playSound("success");
      setIsDialogOpen(false);
      setCurrentStep('preorder');
      setConfirmPaymentSent(false);
      setConfirmPriceMayVary(false);
      router.push(`/dashboard?section=tickets&orderId=${data.orderId}`);
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('tickets-updated'));
    } catch (error: any) {
      toast.error(error.message || t("errorCreatingOrder") || 'Erreur lors de la création de la commande');
      playSound("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => {
          const imageUrl = imageUrls[product.id];
          const hasImage = product.image && imageUrl;
          return (
            <Card 
              key={product.id} 
              className="hover:shadow-lg transition-shadow cursor-pointer overflow-hidden pt-0"
              onClick={() => handleProductClick(product)}
            >
              {hasImage && (
                <div className="relative w-full h-48 overflow-hidden">
                  <img 
                    src={imageUrl} 
                    alt={product.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      console.error('Error loading image for product:', product.id, product.name, 'Image path:', product.image);
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              )}
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle>{product.name}</CardTitle>
                  <Badge variant={product.requires_chat ? 'default' : 'secondary'}>
                    {product.requires_chat ? t("chatRequired") || 'Chat requis' : t("active") || 'Actif'}
                  </Badge>
                </div>
                {product.description && (
                  <CardDescription className="line-clamp-2">
                    {product.description}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-2xl font-bold">
                      ~{product.price} {product.currency === 'EUR' ? '€' : product.currency || 'EUR'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          if (!open) playSound("click");
          setIsDialogOpen(open);
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selectedProduct?.name}
              <Badge variant={selectedProduct?.requires_chat ? 'default' : 'secondary'}>
                {selectedProduct?.requires_chat ? t("chatRequired") || 'Chat requis' : t("active") || 'Actif'}
              </Badge>
            </DialogTitle>
            {selectedProduct?.description && currentStep === 'preorder' && (
              <DialogDescription>{selectedProduct.description}</DialogDescription>
            )}
          </DialogHeader>
          
          {selectedProduct && (
            <div className="space-y-6">
              {/* Bouton pour afficher/masquer les informations produit */}
              {currentStep !== 'preorder' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    playSound("click");
                    setShowProductInfo(!showProductInfo);
                  }}
                  className={`flex items-center ${showProductInfo ? 'mb-4' : 'mb-0'}`}
                >
                  {showProductInfo ? (
                    <>
                      <ChevronUp className="h-3 w-3" />
                      <span className="text-xs">{t("hideInfo") || "Masquer les informations"}</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3 w-3" />
                      <span className="text-xs">{t("showInfo") || "Voir les informations"}</span>
                    </>
                  )}
                </Button>
              )}

              {/* Informations produit avec animation */}
              <div className={`overflow-hidden transition-all duration-300 ease-in-out ${
                currentStep === 'preorder' || showProductInfo 
                  ? 'max-h-[1000px] opacity-100' 
                  : 'max-h-0 opacity-0'
              }`}>
                <div className="space-y-4">
                  {selectedProduct.description && currentStep !== 'preorder' && (
                    <div className="bg-muted/30 p-4 rounded-md border">
                      <Label className="text-sm font-medium text-muted-foreground">{t("description") || "Description"}</Label>
                      <p className="text-sm pt-2">{selectedProduct.description}</p>
                    </div>
                  )}
                  {currentStep === 'preorder' && selectedProduct.description && (
                    <div className="bg-muted/30 p-4 rounded-md border">
                      <Label className="text-sm font-medium text-muted-foreground">{t("description") || "Description"}</Label>
                      <p className="text-sm pt-2">{selectedProduct.description}</p>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-muted/30 p-4 rounded-md items-center border">
                      <Label className="text-sm font-medium text-muted-foreground">{t("price") || "Prix"}</Label>
                      <p className="text-2xl font-bold text-green-500">
                        {selectedProduct.price} {selectedProduct.currency === 'EUR' ? '€' : selectedProduct.currency || 'EUR'}
                      </p>
                    </div>
                    {selectedProduct.games && (
                      <div className="bg-muted/30 p-4 rounded-md items-center border">
                        <Label className="text-sm font-medium text-muted-foreground">{t("games") || "Jeux"}</Label>
                        <p className="text-sm pt-1">{selectedProduct.games}</p>
                      </div>
                    )}
                    {selectedProduct.region && (
                      <div className="bg-muted/30 p-4 rounded-md items-center border">
                        <Label className="text-sm font-medium text-muted-foreground">{t("region") || "Région"}</Label>
                        <p className="text-sm pt-1">{selectedProduct.region}</p>
                      </div>
                    )}
                    {selectedProduct.level && (
                      <div className="bg-muted/30 p-4 rounded-md items-center border">
                        <Label className="text-sm font-medium text-muted-foreground">{t("level") || "Niveau"}</Label>
                        <p className="text-sm pt-1">{selectedProduct.level}</p>
                      </div>
                    )}
                    {selectedProduct.is_ranked !== undefined && (
                      <div className="bg-muted/30 p-4 rounded-md items-center border">
                        <Label className="text-sm font-medium text-muted-foreground">{t("ranked") || "Ranked"}</Label>
                        <p className="text-sm pt-1">{selectedProduct.is_ranked ? t("yes") || 'Oui' : t("no") || 'Non'}</p>
                      </div>
                    )}
                    <div className="bg-muted/30 p-4 rounded-md items-center border">
                      <Label className="text-sm font-medium text-muted-foreground">{t("example") || "Example"}</Label>
                      <p className="text-sm pt-1">{t('exampleText') || "These are examples of informations"}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ligne d'étapes */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 flex-1">
                  <div className="flex flex-col items-center gap-2 flex-1 min-w-0">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border-2 ${
                      currentStep === 'preorder' 
                        ? 'bg-primary text-primary-foreground border-primary' 
                        : 'bg-muted border-muted-foreground/30 text-muted-foreground'
                    }`}>
                      1
                    </div>
                    <span className={`text-xs font-medium text-center ${
                      currentStep === 'preorder' ? '' : 'text-muted-foreground'
                    }`}>{t("preOrderInfo") || "Informations"}</span>
                  </div>
                  <div className={`flex-1 h-0.5 -mt-6 ${
                    currentStep === 'payment' || currentStep === 'confirmation' || currentStep === 'chat' ? 'bg-primary' : 'bg-muted'
                  }`}></div>
                  <div className="flex flex-col items-center gap-2 flex-1 min-w-0">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border-2 ${
                      currentStep === 'payment' 
                        ? 'bg-primary text-primary-foreground border-primary' 
                        : currentStep === 'confirmation' || currentStep === 'chat'
                        ? 'bg-muted border-muted-foreground/30 text-muted-foreground'
                        : 'bg-muted border-muted-foreground/30 text-muted-foreground'
                    }`}>
                      2
                    </div>
                    <span className={`text-xs font-medium text-center ${
                      currentStep === 'payment' ? '' : 'text-muted-foreground'
                    }`}>{t("payment") || "Paiement"}</span>
                  </div>
                  <div className={`flex-1 h-0.5 -mt-6 ${
                    currentStep === 'confirmation' || currentStep === 'chat' ? 'bg-primary' : 'bg-muted'
                  }`}></div>
                  <div className="flex flex-col items-center gap-2 flex-1 min-w-0">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border-2 ${
                      currentStep === 'confirmation' 
                        ? 'bg-primary text-primary-foreground border-primary' 
                        : currentStep === 'chat'
                        ? 'bg-muted border-muted-foreground/30 text-muted-foreground'
                        : 'bg-muted border-muted-foreground/30 text-muted-foreground'
                    }`}>
                      3
                    </div>
                    <span className={`text-xs font-medium text-center ${
                      currentStep === 'confirmation' ? '' : 'text-muted-foreground'
                    }`}>{t("confirmation") || "Confirmation"}</span>
                  </div>
                  <div className={`flex-1 h-0.5 -mt-6 ${
                    currentStep === 'chat' ? 'bg-primary' : 'bg-muted'
                  }`}></div>
                  <div className="flex flex-col items-center gap-2 flex-1 min-w-0">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border-2 ${
                      currentStep === 'chat' 
                        ? 'bg-primary text-primary-foreground border-primary' 
                        : 'bg-muted border-muted-foreground/30 text-muted-foreground'
                    }`}>
                      4
                    </div>
                    <span className={`text-xs font-medium text-center ${
                      currentStep === 'chat' ? '' : 'text-muted-foreground'
                    }`}>{t("chat") || "Chat"}</span>
                  </div>
                </div>
              </div>

              {/* Formulaire de précommande */}
              {currentStep === 'preorder' && (
              <div className="space-y-4 border-t pt-6">
                <h3 className="text-sm font-medium text-muted-foreground">{t("preOrderInfo") || "Informations de précommande"}</h3>
                
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="notes" className="pb-2 block">{t("notes") || "Notes"}</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      rows={3}
                      placeholder={t("notesPlaceholder") || "Informations supplémentaires..."}
                      className="resize-none"
                    />
                  </div>

                  <Button 
                    type="submit" 
                    disabled={isSubmitting} 
                    className="w-full"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {t("processing") || "Traitement..."}
                      </>
                    ) : (
                      t("goToPayment") || "Aller au paiement"
                    )}
                  </Button>
                </form>
              </div>
              )}

              {/* Formulaire de paiement */}
              {currentStep === 'payment' && (
              <div className="space-y-4 border-t pt-6">
                <h3 className="text-sm font-medium text-muted-foreground">{t("paymentInfo") || "Informations de paiement"}</h3>
                
                <form onSubmit={handlePaymentSubmit} className="space-y-4">
                  <div>
                    <Label className="pb-2 block">{t("paymentMethodRequired")}</Label>
                    <div className="grid grid-cols-2 gap-3">
                      {PAYMENT_METHODS.map((method) => {
                        const isSelected = paymentData.payment_method === method.id;
                        return (
                          <Button
                            key={method.id}
                            type="button"
                            variant={isSelected ? 'default' : 'outline'}
                            onClick={() => {
                              playSound("click");
                              setPaymentData({ ...paymentData, payment_method: method.id });
                            }}
                            className={`h-auto py-4 px-4 flex flex-col items-center transition-all ${
                              isSelected 
                                ? method.color 
                                : 'bg-background hover:bg-muted'
                            }`}
                          >
                            <span className="flex items-center justify-center">
                              {method.icon === 'paypal' ? (
                                <Paypal />
                              ) : (
                                <Image
                                  src="/revolut.svg"
                                  alt="Revolut"
                                  width={16}
                                  height={16}
                                  className={theme === 'dark' ? 'invert' : undefined}
                                />
                              )}
                            </span>
                            <span className="font-medium">{method.name}</span>
                          </Button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Afficher le texte de paiement selon la méthode sélectionnée */}
                  {paymentData.payment_method && (
                    <div className="bg-muted/50 p-4 rounded-md border">
                      {paymentData.payment_method === 'PayPal' && selectedProduct.paypal && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 mb-2">
                            <Paypal className="w-4 h-4" />
                            <Label className="text-sm font-medium">{t("paypal") || "Instructions de paiement"}</Label>
                          </div>
                          <div className="text-sm text-muted-foreground whitespace-pre-wrap">
                            {selectedProduct.paypal}
                          </div>
                        </div>
                      )}
                      {paymentData.payment_method === 'Revolut' && selectedProduct.revolut && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 mb-2">
                            <Image
                              src="/revolut.svg"
                              alt="Revolut"
                              width={16}
                              height={16}
                              className={theme === 'dark' ? 'invert' : undefined}
                            />
                            <Label className="text-sm font-medium">{t("revolut") || "Instructions de paiement"}</Label>
                          </div>
                          <div className="text-sm text-muted-foreground whitespace-pre-wrap">
                            {selectedProduct.revolut}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="sender_first_name" className="pb-2 block">{t("senderFirstName") || "Prénom de l'expéditeur"}</Label>
                      <Input
                        id="sender_first_name"
                        value={paymentData.sender_first_name}
                        onChange={(e) => setPaymentData({ ...paymentData, sender_first_name: e.target.value })}
                        placeholder={t("senderFirstNamePlaceholder") || "Prénom"}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="sender_last_name" className="pb-2 block">{t("senderLastName") || "Nom de l'expéditeur"}</Label>
                      <Input
                        id="sender_last_name"
                        value={paymentData.sender_last_name}
                        onChange={(e) => setPaymentData({ ...paymentData, sender_last_name: e.target.value })}
                        placeholder={t("senderLastNamePlaceholder") || "Nom"}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="sender_account" className="pb-2 block">
                      {t("senderAccount") || "Compte de l'expéditeur"} *
                    </Label>
                    <Input
                      id="sender_account"
                      value={paymentData.sender_account}
                      onChange={(e) => setPaymentData({ ...paymentData, sender_account: e.target.value })}
                      placeholder={
                        paymentData.payment_method === 'PayPal' ? t("senderAccountPlaceholderPayPal") || 'exemple@email.com' : 
                        paymentData.payment_method === 'Revolut' ? t("senderAccountPlaceholderRevolut") || 'exemple@email.com' : 
                        'exemple@email.com'
                      }
                      required
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      type="button"
                      variant="outline"
                      onClick={() => {
                        playSound("click");
                        setCurrentStep('preorder');
                      }}
                      className="flex-1"
                    >
                      {t("back") || "Retour"}
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={isSubmitting || !paymentData.payment_method || !paymentData.sender_first_name || !paymentData.sender_last_name || !paymentData.sender_account} 
                      className="flex-1"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          {t("processing") || "Traitement..."}
                        </>
                      ) : (
                        t("confirmPayment") || "Confirmer le paiement"
                      )}
                    </Button>
                  </div>
                </form>
              </div>
              )}

              {/* Formulaire de confirmation */}
              {currentStep === 'confirmation' && (
              <div className="space-y-4 border-t pt-6">
                <h3 className="text-sm font-medium text-muted-foreground">{t("confirmation") || "Confirmation"}</h3>
                
                <form onSubmit={handleConfirmationSubmit} className="space-y-4">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-md">
                        <div className="flex items-center gap-2 mb-2">
                          <Paypal className="w-4 h-4" />
                          <Label className="text-sm font-medium">PayPal</Label>
                        </div>
                        <p className="text-sm font-mono text-muted-foreground">{PAYMENT_ACCOUNTS.PayPal}</p>
                      </div>
                      <div className="rounded-md">
                        <div className="flex items-center gap-2 mb-2">
                          <Image
                            src="/revolut.svg"
                            alt="Revolut"
                            width={16}
                            height={16}
                            className={theme === 'dark' ? 'invert' : undefined}
                          />
                          <Label className="text-sm font-medium">Revolut</Label>
                        </div>
                        <p className="text-sm font-mono text-muted-foreground">{PAYMENT_ACCOUNTS.Revolut}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md p-4">
                      <div className="flex items-start space-x-3">
                        <Checkbox
                          id="confirm-payment-sent"
                          checked={confirmPaymentSent}
                          onCheckedChange={(checked) => {
                            playSound("click");
                            setConfirmPaymentSent(!!checked);
                          }}
                          className="mt-0.5"
                        />
                        <Label htmlFor="confirm-payment-sent" className="text-sm cursor-pointer leading-relaxed">
                          {t("paymentConfirmation") || "Je confirme avoir envoyé le paiement"}
                        </Label>
                      </div>
                    </div>
                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md p-4">
                      <div className="flex items-start space-x-3">
                        <Checkbox
                          id="confirm-price-may-vary"
                          checked={confirmPriceMayVary}
                          onCheckedChange={(checked) => {
                            playSound("click");
                            setConfirmPriceMayVary(!!checked);
                          }}
                          className="mt-0.5"
                        />
                        <Label htmlFor="confirm-price-may-vary" className="text-sm cursor-pointer leading-relaxed">
                          {t("priceMayVaryConfirmation") || "Je comprends que le prix peut varier selon les caractéristiques du compte"}
                        </Label>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      type="button"
                      variant="outline"
                      onClick={() => {
                        playSound("click");
                        setCurrentStep('payment');
                      }}
                      className="flex-1"
                    >
                      {t("back") || "Retour"}
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={isSubmitting || !confirmPaymentSent || !confirmPriceMayVary} 
                      className="flex-1"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          {t("processing") || "Traitement..."}
                        </>
                      ) : (
                        t("confirm") || "Confirmer"
                      )}
                    </Button>
                  </div>
                </form>
              </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
