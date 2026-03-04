"use client";

import { ShopCheat } from "@/types/shop";
import { useState, useEffect, useCallback, useRef } from "react";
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
import { Skeleton } from "@/components/ui/skeleton";

interface ShopCheatsClientProps {
  userId: string | null;
}

const PLATFORMS = ['PC', 'Xbox', 'PlayStation', 'Nintendo Switch', 'Mobile'];
const STATUSES = ['Undetected', 'Detected', 'Working', 'Not Working', 'Unknown'];
const CURRENCIES = ['EUR', 'USD', 'GBP'];

type Step = 'preorder' | 'payment' | 'confirmation' | 'chat';

const PAYMENT_ACCOUNTS = {
  PayPal: 'paypal@hackoncod.com', // À remplacer par le vrai compte PayPal
  Revolut: 'revolut@hackoncod.com' // À remplacer par le vrai compte Revolut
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

export function ShopCheatsClient({ userId }: ShopCheatsClientProps) {
  const router = useRouter();
  const t = useTranslations("shop.cheats");
  const [products, setProducts] = useState<ShopCheat[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<ShopCheat | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [games, setGames] = useState<{ id: string; title: string }[]>([]);
  const [formData, setFormData] = useState({ game_id: '', platform: '', status: '', currency: 'EUR', notes: '', price_id: '' });
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [loadingImages, setLoadingImages] = useState<Set<string>>(new Set());
  const [currentStep, setCurrentStep] = useState<Step>('preorder');
  const [showProductInfo, setShowProductInfo] = useState(true);
  const [paymentData, setPaymentData] = useState({
    payment_method: '',
    sender_first_name: '',
    sender_last_name: '',
    sender_account: ''
  });
  const [confirmPaymentSent, setConfirmPaymentSent] = useState(false);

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

  // Charger les produits de manière asynchrone
  useEffect(() => {
    const loadProducts = async () => {
      setIsLoadingProducts(true);
      try {
        const response = await fetch('/api/shop/cheats');
        if (response.ok) {
          const data = await response.json();
          setProducts(data.products || []);
        }
      } catch (error) {
        console.error('Error loading products:', error);
      } finally {
        setIsLoadingProducts(false);
      }
    };

    loadProducts();
  }, []);

  // Charger la liste des jeux depuis l'API
  useEffect(() => {
    const loadGames = async () => {
      try {
        const response = await fetch('/api/games/all');
        if (response.ok) {
          const data = await response.json();
          setGames(data.games || []);
        }
      } catch (error) {
        console.error('Error loading games:', error);
      }
    };
    loadGames();
  }, []);

  // Nettoyer le cache expiré au chargement
  useEffect(() => {
    cleanExpiredImageCache();
  }, []);

  // Charger les images progressivement une par une
  const loadImageForProduct = useCallback(async (productId: string, imagePath: string) => {
    if (imageUrls[productId] || loadingImages.has(productId)) {
      return;
    }

    setLoadingImages(prev => new Set(prev).add(productId));
    
    try {
      const url = await getShopImageUrl(imagePath);
      if (url) {
        setImageUrls(prev => ({ ...prev, [productId]: url }));
      }
    } catch (error) {
      console.error(`Error loading image for product ${productId}:`, error);
    } finally {
      setLoadingImages(prev => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
    }
  }, [imageUrls, loadingImages]);

  // Charger les images progressivement après que les produits sont chargés
  useEffect(() => {
    if (products.length === 0) return;

    // Charger les premières images immédiatement
    const firstBatch = products.slice(0, 4);
    firstBatch.forEach((product, index) => {
      if (product.image) {
        setTimeout(() => {
          loadImageForProduct(product.id, product.image!);
        }, index * 100); // Délai progressif pour éviter de surcharger
      }
    });

    // Charger le reste progressivement
    const remainingProducts = products.slice(4);
    remainingProducts.forEach((product, index) => {
      if (product.image) {
        setTimeout(() => {
          loadImageForProduct(product.id, product.image!);
        }, (index + 4) * 150); // Délai plus long pour les suivants
      }
    });
  }, [products, loadImageForProduct]);

  const handleProductClick = (product: ShopCheat) => {
    playSound("click");
    setSelectedProduct(product);
    setCurrentStep('preorder');
    setShowProductInfo(true);
    const defaultPrice = product.prices && product.prices.length > 0 ? product.prices[0].id : '';
    // Trouver le jeu correspondant au nom du jeu du cheat
    const matchingGame = games.find(g => g.title === product.game);
    setFormData({ 
      game_id: matchingGame?.id || '', 
      platform: product.platform || 'PC', 
      status: product.status || '', 
      currency: product.prices && product.prices.length > 0 ? product.prices[0].currency : 'EUR', 
      notes: '',
      price_id: defaultPrice
    });
    setPaymentData({
      payment_method: '',
      sender_first_name: '',
      sender_last_name: '',
      sender_account: ''
    });
    setConfirmPaymentSent(false);
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playSound("click");
    if (!userId) {
      toast.error(t("mustBeLoggedIn"));
      playSound("error");
      return;
    }

    if (!selectedProduct) return;

    const selectedPrice = selectedProduct.prices?.find(p => p.id === formData.price_id);
    if (!selectedPrice) {
      toast.error(t("selectPrice"));
      playSound("error");
      return;
    }

    // Passer à l'étape paiement sans créer la commande
    setCurrentStep('payment');
    setShowProductInfo(false); // Masquer les informations automatiquement
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playSound("click");
    // Passer à l'étape confirmation sans créer la commande
    setCurrentStep('confirmation');
  };

  const handleConfirmationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playSound("click");
    if (!userId) {
      toast.error(t("mustBeLoggedIn"));
      playSound("error");
      return;
    }

    if (!selectedProduct) {
      toast.error(t("productNotFound"));
      playSound("error");
      return;
    }

    if (!confirmPaymentSent) {
      toast.error(t("confirmPaymentSent"));
      playSound("error");
      return;
    }

    const selectedPrice = selectedProduct.prices?.find(p => p.id === formData.price_id);
    if (!selectedPrice) {
      toast.error(t("selectPrice"));
      playSound("error");
      return;
    }

    setIsSubmitting(true);

    try {
      // Créer la commande avec toutes les données (précommande + paiement + confirmation)
      const response = await fetch('/api/shop/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: selectedProduct.id,
          productType: 'cheat',
          price: selectedPrice.price,
          priceId: selectedPrice.id,
          preOrderData: {
            ...formData,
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
        throw new Error(data.error || t("errorCreatingOrder"));
      }

      // Enregistrer les informations de paiement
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

      toast.success(t("orderCreated"));
      toast.loading(t("loadingTicket") || "Chargement du ticket...", { id: "ticket-loading" });
      playSound("success");
      setIsDialogOpen(false);
      setCurrentStep('preorder');
      setConfirmPaymentSent(false);
      router.push(`/dashboard?section=tickets&orderId=${data.orderId}`);
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('tickets-updated'));
    } catch (error: any) {
      toast.error(error.message || t("errorCreatingOrder"));
      playSound("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Afficher les skeletons pendant le chargement
  if (isLoadingProducts) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Card key={index} className="overflow-hidden pt-0">
            <Skeleton className="w-full h-48" />
            <CardHeader>
              <div className="flex items-start justify-between">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-5 w-16" />
              </div>
              <Skeleton className="h-4 w-full mt-2" />
              <Skeleton className="h-4 w-3/4 mt-1" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{t("noCheatsAvailable")}</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => {
          const imageUrl = imageUrls[product.id];
          const isLoadingImage = loadingImages.has(product.id);
          
          return (
            <Card 
              key={product.id} 
              className="hover:shadow-lg transition-shadow cursor-pointer overflow-hidden pt-0"
              onClick={() => handleProductClick(product)}
            >
              {isLoadingImage ? (
                <Skeleton className="w-full h-48" />
              ) : imageUrl ? (
                <div className="relative w-full h-48 overflow-hidden">
                  <img 
                    src={imageUrl} 
                    alt={product.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              ) : null}
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle>{product.name}</CardTitle>
                  <Badge variant={product.is_active ? 'default' : 'secondary'}>
                    {product.is_active ? t("active") : t("inactive")}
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
                  {product.prices && product.prices.length > 0 ? (
                    <div className="flex flex-col">
                      <span className="text-xs text-muted-foreground">{t("startingFrom")}</span>
                      <span className="text-2xl font-bold">
                        {Math.min(...product.prices.map(p => p.price))} {product.prices[0].currency === 'EUR' ? '€' : product.prices[0].currency}
                      </span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">{t("priceNotAvailable")}</span>
                  )}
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
              <Badge variant={selectedProduct?.is_active ? 'default' : 'secondary'}>
                {selectedProduct?.is_active ? t("active") : t("inactive")}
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
                      <span className="text-xs">{t("hideInfo")}</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3 w-3" />
                      <span className="text-xs">{t("showInfo")}</span>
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
                      <Label className="text-sm font-medium text-muted-foreground">{t("description")}</Label>
                      <p className="text-sm pt-2">{selectedProduct.description}</p>
                    </div>
                  )}
                  {currentStep === 'preorder' && selectedProduct.description && (
                    <div className="bg-muted/30 p-4 rounded-md border">
                      <Label className="text-sm font-medium text-muted-foreground">{t("description")}</Label>
                      <p className="text-sm pt-2">{selectedProduct.description}</p>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                {selectedProduct.prices && selectedProduct.prices.length > 0 && (
                  <div className="bg-muted/30 p-4 rounded-md items-center border">
                    <Label className="text-sm font-medium text-muted-foreground">{t("price")}</Label>
                    {formData.price_id ? (
                      <p className="text-2xl font-bold text-green-500">
                        {selectedProduct.prices.find(p => p.id === formData.price_id)?.price} {selectedProduct.prices.find(p => p.id === formData.price_id)?.currency === 'EUR' ? '€' : selectedProduct.prices.find(p => p.id === formData.price_id)?.currency}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">{t("selectSubscription")}</p>
                    )}
                  </div>
                )}
                {selectedProduct.game && (
                  <div className="bg-muted/30 p-4 rounded-md items-center pt-5 border">
                    <Label className="text-sm font-medium text-muted-foreground">{t("game")}</Label>
                    <p className="text-sm pt-1">{selectedProduct.game}</p>
                  </div>
                )}
                {selectedProduct.platform && (
                  <div className="bg-muted/30 p-4 rounded-md items-center border">
                    <Label className="text-sm font-medium text-muted-foreground">{t("platform")}</Label>
                    <p className="text-sm pt-1">{selectedProduct.platform}</p>
                  </div>
                )}
                {selectedProduct.status && (
                  <div className="bg-muted/30 p-4 rounded-md items-center border">
                    <Label className="text-sm font-medium text-muted-foreground">{t("status")}</Label>
                    <p className="text-sm pt-1">{selectedProduct.status}</p>
                  </div>
                )}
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
                    }`}>{t("preOrderInfo")}</span>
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
                    }`}>{t("payment")}</span>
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
                    }`}>{t("confirmation")}</span>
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
                    }`}>{t("chat")}</span>
                  </div>
                </div>
              </div>

              {/* Formulaire de précommande */}
              {currentStep === 'preorder' && (
              <div className="space-y-4 border-t pt-6">
                <h3 className="text-sm font-medium text-muted-foreground">{t("preOrderInfo")}</h3>
                
                <form onSubmit={handleSubmit} className="space-y-4">
                  {selectedProduct.prices && selectedProduct.prices.length > 0 && (
                    <div>
                      <Label htmlFor="price_id" className="pb-2 block">{t("selectSubscriptionRequired")}</Label>
                      <Select
                        value={formData.price_id}
                        onValueChange={(value) => {
                          playSound("click");
                          const price = selectedProduct.prices?.find(p => p.id === value);
                          setFormData({ 
                            ...formData, 
                            price_id: value,
                            currency: price?.currency || 'EUR'
                          });
                        }}
                        required
                      >
                        <SelectTrigger id="price_id" className="w-full">
                          <SelectValue placeholder={t("selectPricePlaceholder")} />
                        </SelectTrigger>
                        <SelectContent>
                          {selectedProduct.prices.map((price) => (
                            <SelectItem key={price.id} value={price.id}>
                              {price.label} - {price.price} {price.currency === 'EUR' ? '€' : price.currency}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="game_id" className="pb-2 block">{t("game")}</Label>
                      <Select
                        value={formData.game_id}
                        disabled
                        required
                      >
                        <SelectTrigger id="game_id" className="w-full">
                          <SelectValue placeholder={t("game")} />
                        </SelectTrigger>
                        <SelectContent>
                          {selectedProduct.game && (
                            <SelectItem value={formData.game_id || 'none'}>
                              {selectedProduct.game}
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="platform" className="pb-2 block">{t("platform")}</Label>
                      <Select
                        value={formData.platform || 'PC'}
                        disabled
                        required
                      >
                        <SelectTrigger id="platform" className="w-full">
                          <SelectValue placeholder={t("platform")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={formData.platform || 'PC'}>
                            {formData.platform || 'PC'}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="notes" className="pb-2 block">{t("notes")}</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      rows={3}
                      placeholder={t("notesPlaceholder")}
                      className="resize-none"
                    />
                  </div>

                  <Button 
                    type="submit" 
                    disabled={isSubmitting || !formData.price_id} 
                    className="w-full"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {t("processing")}
                      </>
                    ) : (
                      t("goToPayment")
                    )}
                  </Button>
                </form>
              </div>
              )}

              {/* Formulaire de paiement */}
              {currentStep === 'payment' && (
              <div className="space-y-4 border-t pt-6">
                <h3 className="text-sm font-medium text-muted-foreground">{t("paymentInfo")}</h3>
                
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
                                  className={isSelected ? '' : 'invert'} 
                                  alt="Revolut" 
                                  width={16} 
                                  height={16} 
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
                            <Label className="text-sm font-medium">{t("paymentInstructions")}</Label>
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
                              className="invert" 
                              alt="Revolut" 
                              width={16} 
                              height={16} 
                            />
                            <Label className="text-sm font-medium">{t("paymentInstructions")}</Label>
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
                      <Label htmlFor="sender_first_name" className="pb-2 block">{t("senderFirstName")}</Label>
                      <Input
                        id="sender_first_name"
                        value={paymentData.sender_first_name}
                        onChange={(e) => setPaymentData({ ...paymentData, sender_first_name: e.target.value })}
                        placeholder={t("senderFirstNamePlaceholder")}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="sender_last_name" className="pb-2 block">{t("senderLastName")}</Label>
                      <Input
                        id="sender_last_name"
                        value={paymentData.sender_last_name}
                        onChange={(e) => setPaymentData({ ...paymentData, sender_last_name: e.target.value })}
                        placeholder={t("senderLastNamePlaceholder")}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="sender_account" className="pb-2 block">
                      {t("senderAccount")} *
                    </Label>
                    <Input
                      id="sender_account"
                      value={paymentData.sender_account}
                      onChange={(e) => setPaymentData({ ...paymentData, sender_account: e.target.value })}
                      placeholder={
                        paymentData.payment_method === 'PayPal' ? t("senderAccountPlaceholderPayPal") : 
                        paymentData.payment_method === 'Revolut' ? t("senderAccountPlaceholderRevolut") : 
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
                      {t("back")}
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={isSubmitting || !paymentData.payment_method || !paymentData.sender_first_name || !paymentData.sender_last_name || !paymentData.sender_account} 
                      className="flex-1"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          {t("processing")}
                        </>
                      ) : (
                        t("confirmPayment")
                      )}
                    </Button>
                  </div>
                </form>
              </div>
              )}

              {/* Formulaire de confirmation */}
              {currentStep === 'confirmation' && (
              <div className="space-y-4 border-t pt-6">
                <h3 className="text-sm font-medium text-muted-foreground">{t("confirmation")}</h3>
                
                <form onSubmit={handleConfirmationSubmit} className="space-y-4">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-md">
                        <div className="flex items-center gap-2 mb-2">
                          <Paypal className="w-4 h-4" />
                          <Label className="text-sm font-medium">{t("paypal")}</Label>
                        </div>
                        <p className="text-sm font-mono text-muted-foreground">{PAYMENT_ACCOUNTS.PayPal}</p>
                      </div>
                      <div className="rounded-md">
                        <div className="flex items-center gap-2 mb-2">
                          <Image 
                            src="/revolut.svg" 
                            className="invert" 
                            alt="Revolut" 
                            width={16} 
                            height={16} 
                          />
                          <Label className="text-sm font-medium">{t("revolut")}</Label>
                        </div>
                        <p className="text-sm font-mono text-muted-foreground">{PAYMENT_ACCOUNTS.Revolut}</p>
                      </div>
                    </div>
                  </div>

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
                        {t("paymentConfirmation")}
                      </Label>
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
                      {t("back")}
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={isSubmitting || !confirmPaymentSent} 
                      className="flex-1"
                    >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {t("processing")}
                      </>
                    ) : (
                      t("confirm")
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

