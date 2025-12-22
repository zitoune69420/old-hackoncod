"use client";

import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Vente } from "@/types/products-sales";

interface ViewVenteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vente: Vente | null;
}

export function ViewVenteDialog({ open, onOpenChange, vente }: ViewVenteDialogProps) {
  if (!vente) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            {vente.title}
            <Badge variant={vente.type === 'compte' ? 'default' : 'secondary'}>
              {vente.type === 'compte' ? 'Compte' : 'Cheat'}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-muted-foreground">Prix</Label>
              <p className="text-2xl font-bold text-green-500">{vente.price.toString()}€</p>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-muted-foreground">Date de vente</Label>
              <p className="text-sm pt-1">
                {new Date(vente.date as string).toLocaleDateString('fr-FR', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <Label className="text-sm font-medium text-muted-foreground">Vendeur</Label>
              {vente.sellerInfo ? (
                <div className="flex items-center gap-3 p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
                  {vente.sellerInfo.avatar && (
                    <img
                      src={vente.sellerInfo.avatar.link}
                      alt="Avatar vendeur"
                      className="w-10 h-10 rounded-full"
                    />
                  )}
                  <div>
                    <div className="font-medium">{vente.sellerInfo.global_name || vente.sellerInfo.username}</div>
                    <div className="text-xs text-muted-foreground">{vente.sellerInfo.id}</div>
                  </div>
                </div>
              ) : (
                <div className="p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
                  <div className="text-sm">{vente.selled_by}</div>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <Label className="text-sm font-medium text-muted-foreground">Acheteur</Label>
              {vente.buyerInfo ? (
                <div className="flex items-center gap-3 p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
                  {vente.buyerInfo.avatar && (
                    <img
                      src={vente.buyerInfo.avatar.link}
                      alt="Avatar acheteur"
                      className="w-10 h-10 rounded-full"
                    />
                  )}
                  <div>
                    <div className="font-medium">{vente.buyerInfo.global_name || vente.buyerInfo.username}</div>
                    <div className="text-xs text-muted-foreground">{vente.buyerInfo.id}</div>
                  </div>
                </div>
              ) : vente.buy_by ? (
                <div className="p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
                  <div className="text-sm">{vente.buy_by}</div>
                </div>
              ) : (
                <div className="p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
                  <div className="text-sm text-muted-foreground">Non vendu</div>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          {vente.notes && (
            <div className="space-y-3">
              <Label className="text-sm font-medium text-muted-foreground">Notes</Label>
              <div className="p-3 border rounded-lg bg-neutral-50 dark:bg-neutral-900/50">
                <p className="text-sm">{vente.notes}</p>
              </div>
            </div>
          )}

          {/* Détails selon le type */}
          {vente.type === 'compte' && vente.compte && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground">Détails du Compte</h3>

              <div className="grid grid-cols-2 gap-4 dark:bg-neutral-900/50 bg-neutral-100 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800/50">
                <div className="space-y-1">
                  <p className="text-sm font-mono font-bold">{vente.compte.email}</p>
                  <Label className="text-xs text-muted-foreground">Email</Label>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold">{vente.compte.login}</p>
                  <Label className="text-xs text-muted-foreground">Login</Label>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-mono font-bold">{vente.compte.old_password}</p>
                  <Label className="text-xs text-muted-foreground">Ancien mot de passe</Label>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-mono font-bold">{vente.compte.new_password}</p>
                  <Label className="text-xs text-muted-foreground">Nouveau mot de passe</Label>
                </div>
              </div>

              <div className="dark:bg-neutral-900/50 bg-neutral-100 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800/50 space-y-3">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold">{vente.compte.level}</p>
                    <Label className="text-xs text-muted-foreground">Niveau</Label>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-green-500">{vente.compte.balance}€</p>
                    <Label className="text-xs text-muted-foreground">Solde</Label>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold">{(vente.compte && 'two_fa' in vente.compte) ? (vente.compte as any).two_fa ? 'Activé' : 'Désactivé' : 'Inconnu'}</p>
                    <Label className="text-xs text-muted-foreground">2FA</Label>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1 col-span-1">
                    <p className="text-sm font-bold">{vente.compte.country}</p>
                    <Label className="text-xs text-muted-foreground">Pays</Label>
                  </div>
                  <div className="space-y-1 col-span-1">
                    <p className="text-sm font-bold">{vente.compte.region}</p>
                    <Label className="text-xs text-muted-foreground">Région</Label>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold">{vente.compte.friends}</p>
                    <Label className="text-xs text-muted-foreground">Amis</Label>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold">{(vente.compte && 'total_games' in vente.compte) ? (vente.compte as any).total_games?.toString() || '' : 'Inconnu'}</p>
                    <Label className="text-xs text-muted-foreground">Jeux</Label>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold">{(vente.compte && 'total_skins' in vente.compte) ? (vente.compte as any).total_skins?.toString() || '' : 'Inconnu'}</p>
                    <Label className="text-xs text-muted-foreground">Skins</Label>
                  </div>
                </div>
              </div>

              <div className="dark:bg-neutral-900/50 bg-neutral-100 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800/50">
                <div className="space-y-1">
                  <p className="text-sm font-bold">{(vente.compte && 'secret' in vente.compte) ? (vente.compte as any).secret || '' : 'Inconnu'}</p>
                  <Label className="text-xs text-muted-foreground">Question secrète</Label>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold">
                      {(vente.compte && 'last_activity' in vente.compte) ? (vente.compte as any).last_activity ?
                        new Date((vente.compte as any).last_activity as string).toLocaleDateString('fr-FR') :
                        'Inconnue'
                      : 'Inconnu'}
                    </p>
                    <Label className="text-xs text-muted-foreground">Dernière activité</Label>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold">
                      {(vente.compte && 'register_date' in vente.compte) ? (vente.compte as any).register_date ?
                        new Date((vente.compte as any).register_date as string).toLocaleDateString('fr-FR') :
                        'Inconnue'
                      : 'Inconnu'}
                    </p>
                    <Label className="text-xs text-muted-foreground">Date d&apos;inscription</Label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {vente.type === 'cheat' && vente.cheat && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground">Détails du Cheat</h3>

              <div className="dark:bg-neutral-900/50 bg-neutral-100 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800/50">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1 col-span-2">
                    <p className="text-sm font-mono font-bold">
                      {(vente.cheat && 'key' in vente.cheat) ? (vente.cheat as any).key || '' : 'Inconnu'}
                    </p>
                    <Label className="text-xs text-muted-foreground">Clé d&apos;activation</Label>
                  </div>
                  <div className="space-y-1 col-span-1">
                    <p className="text-sm font-bold">{(vente.cheat && 'review' in vente.cheat) ? (vente.cheat as any).review ? 'Positif' : 'Négatif' : 'Inconnu'}</p>
                    <Label className="text-xs text-muted-foreground">Avis</Label>
                  </div>
                </div>

                <div className="space-y-1 mt-2">
                  <a
                    href={vente.cheat.link || ''}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm hover:underline break-all font-bold"
                  >
                    {vente.cheat.link}
                  </a>
                  <Label className="text-xs text-muted-foreground">Lien de téléchargement</Label>
                </div>
              </div>

              <div className="dark:bg-neutral-900/50 bg-neutral-100 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800/50 space-y-1">
                <pre className="text-sm dark:text-neutral-200 text-neutral-500 whitespace-pre-wrap">{(vente.cheat && 'help' in vente.cheat) ? (vente.cheat as any).help || '' : 'Inconnu'}</pre>
                <Label className="text-xs text-muted-foreground">Instructions d&apos;aide</Label>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
