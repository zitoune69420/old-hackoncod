"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NewVenteForm, Vente } from "@/types/products-sales";

interface EditVenteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEditVente: (vente: NewVenteForm, venteId: number) => Promise<void>;
  editingVente: Vente | null;
}

export function EditVenteDialog({ 
  open, 
  onOpenChange, 
  onEditVente, 
  editingVente 
}: EditVenteDialogProps) {
  const [editVente, setEditVente] = useState<NewVenteForm>({
    title: '',
    price: '',
    price_without_benefit: '',
    type: 'compte',
    notes: '',
    selled_by: '',
    buy_by: '',
    email: '',
    login: '',
    old_mdp: '',
    new_mdp: '',
    secret: '',
    balance: '',
    level: '',
    country: '',
    region: '',
    origin: '',
    last_activity: '',
    register_date: '',
    two_fa: false,
    friends: '',
    total_games: '',
    total_skins: '',
    cheat_key: '',
    link: '',
    help: '',
    review: false
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingVente) {
      setEditVente({
        title: editingVente.title,
        price: editingVente.price,
        price_without_benefit: editingVente.price_without_benefit || '',
        type: editingVente.type,
        notes: editingVente.notes || '',
        selled_by: editingVente.selled_by,
        buy_by: editingVente.buy_by || '',
        email: editingVente.compte?.email || '',
        login: editingVente.compte?.login || '',
        old_mdp: editingVente.compte?.old_mdp || '',
        new_mdp: editingVente.compte?.new_mdp || '',
        secret: editingVente.compte?.secret || '',
        balance: editingVente.compte?.balance || '',
        level: editingVente.compte?.level?.toString() || '',
        country: editingVente.compte?.country || '',
        region: editingVente.compte?.region || '',
        origin: editingVente.compte?.origin || '',
        last_activity: editingVente.compte?.last_activity || '',
        register_date: editingVente.compte?.register_date || '',
        two_fa: editingVente.compte?.two_fa || false,
        friends: editingVente.compte?.friends?.toString() || '',
        total_games: editingVente.compte?.total_games?.toString() || '',
        total_skins: editingVente.compte?.total_skins?.toString() || '',
        cheat_key: editingVente.cheat?.cheat_key || '',
        link: editingVente.cheat?.link || '',
        help: editingVente.cheat?.help || '',
        review: editingVente.cheat?.review || false
      });
    }
  }, [editingVente]);

  const handleSubmit = async () => {
    if (!editingVente || !editVente.title || !editVente.price) return;
    
    setIsSubmitting(true);
    try {
      await onEditVente(editVente, editingVente.id);
      onOpenChange(false);
    } catch (error) {
      console.error('Error editing vente:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!editingVente) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Modifier la vente</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 flex-1 overflow-y-auto pr-2">
          {/* Informations générales */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Informations générales</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Titre *</Label>
                <Input
                  id="edit-title"
                  value={editVente.title}
                  onChange={(e) => setEditVente({ ...editVente, title: e.target.value })}
                  placeholder="Titre de la vente"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-type">Type *</Label>
                <Select value={editVente.type} onValueChange={(value: 'compte' | 'cheat') => setEditVente({ ...editVente, type: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="compte">Compte</SelectItem>
                    <SelectItem value="cheat">Cheat</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-price">Prix de vente (€) *</Label>
                <Input
                  id="edit-price"
                  type="number"
                  step="0.01"
                  value={editVente.price}
                  onChange={(e) => setEditVente({ ...editVente, price: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-price_without_benefit">Prix sans bénéfice (€)</Label>
                <Input
                  id="edit-price_without_benefit"
                  type="number"
                  step="0.01"
                  value={editVente.price_without_benefit}
                  onChange={(e) => setEditVente({ ...editVente, price_without_benefit: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-buy_by">Acheteur</Label>
              <Input
                id="edit-buy_by"
                value={editVente.buy_by}
                onChange={(e) => setEditVente({ ...editVente, buy_by: e.target.value })}
                placeholder="ID Discord de l'acheteur"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-notes">Notes</Label>
              <Textarea
                id="edit-notes"
                value={editVente.notes}
                onChange={(e) => setEditVente({ ...editVente, notes: e.target.value })}
                placeholder="Notes optionnelles..."
                rows={3}
              />
            </div>
          </div>

          {/* Détails selon le type */}
          {editVente.type === 'compte' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Détails du compte</h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-email">Email *</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={editVente.email}
                    onChange={(e) => setEditVente({ ...editVente, email: e.target.value })}
                    placeholder="email@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-login">Login *</Label>
                  <Input
                    id="edit-login"
                    value={editVente.login}
                    onChange={(e) => setEditVente({ ...editVente, login: e.target.value })}
                    placeholder="Nom d'utilisateur"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-old_mdp">Ancien mot de passe *</Label>
                  <Input
                    id="edit-old_mdp"
                    value={editVente.old_mdp}
                    onChange={(e) => setEditVente({ ...editVente, old_mdp: e.target.value })}
                    placeholder="Ancien mot de passe"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-new_mdp">Nouveau mot de passe *</Label>
                  <Input
                    id="edit-new_mdp"
                    value={editVente.new_mdp}
                    onChange={(e) => setEditVente({ ...editVente, new_mdp: e.target.value })}
                    placeholder="Nouveau mot de passe"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-secret">Question secrète *</Label>
                  <Input
                    id="edit-secret"
                    value={editVente.secret}
                    onChange={(e) => setEditVente({ ...editVente, secret: e.target.value })}
                    placeholder="Question secrète"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-balance">Solde (€)</Label>
                  <Input
                    id="edit-balance"
                    type="number"
                    step="0.01"
                    value={editVente.balance}
                    onChange={(e) => setEditVente({ ...editVente, balance: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-level">Niveau</Label>
                  <Input
                    id="edit-level"
                    type="number"
                    value={editVente.level}
                    onChange={(e) => setEditVente({ ...editVente, level: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-country">Pays</Label>
                  <Input
                    id="edit-country"
                    value={editVente.country}
                    onChange={(e) => setEditVente({ ...editVente, country: e.target.value })}
                    placeholder="Pays"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-region">Région</Label>
                  <Input
                    id="edit-region"
                    value={editVente.region}
                    onChange={(e) => setEditVente({ ...editVente, region: e.target.value })}
                    placeholder="Région"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-origin">Origine</Label>
                <Select value={editVente.origin} onValueChange={(value) => setEditVente({ ...editVente, origin: value })}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Sélectionner l'origine" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Brute-force">Brute-force</SelectItem>
                    <SelectItem value="Phishing">Phishing</SelectItem>
                    <SelectItem value="Stealer">Stealer</SelectItem>
                    <SelectItem value="Personal">Personal</SelectItem>
                    <SelectItem value="Resale">Resale</SelectItem>
                    <SelectItem value="Dummy">Dummy</SelectItem>
                    <SelectItem value="Autoreger">Autoreger</SelectItem>
                    <SelectItem value="Retrieve via support">Retrieve via support</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-last_activity">Dernière activité</Label>
                  <Input
                    id="edit-last_activity"
                    type="date"
                    value={editVente.last_activity}
                    onChange={(e) => setEditVente({ ...editVente, last_activity: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-register_date">Date d&apos;inscription</Label>
                  <Input
                    id="edit-register_date"
                    type="date"
                    value={editVente.register_date}
                    onChange={(e) => setEditVente({ ...editVente, register_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-friends">Nombre d&apos;amis</Label>
                  <Input
                    id="edit-friends"
                    type="number"
                    value={editVente.friends}
                    onChange={(e) => setEditVente({ ...editVente, friends: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-total_games">Nombre de jeux</Label>
                  <Input
                    id="edit-total_games"
                    type="number"
                    value={editVente.total_games}
                    onChange={(e) => setEditVente({ ...editVente, total_games: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-total_skins">Nombre de skins</Label>
                  <Input
                    id="edit-total_skins"
                    type="number"
                    value={editVente.total_skins}
                    onChange={(e) => setEditVente({ ...editVente, total_skins: e.target.value })}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  id="edit-two_fa"
                  type="checkbox"
                  checked={editVente.two_fa}
                  onChange={(e) => setEditVente({ ...editVente, two_fa: e.target.checked })}
                  className="rounded border-neutral-300"
                />
                <Label htmlFor="edit-two_fa">Authentification à deux facteurs activée</Label>
              </div>
            </div>
          )}

          {editVente.type === 'cheat' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Détails du cheat</h3>

              <div className="space-y-2">
                <Label htmlFor="edit-cheat_key">Clé d&apos;activation *</Label>
                <Input
                  id="edit-cheat_key"
                  value={editVente.cheat_key}
                  onChange={(e) => setEditVente({ ...editVente, cheat_key: e.target.value })}
                  placeholder="Clé d&apos;activation du cheat"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-link">Lien de téléchargement *</Label>
                <Input
                  id="edit-link"
                  type="url"
                  value={editVente.link}
                  onChange={(e) => setEditVente({ ...editVente, link: e.target.value })}
                  placeholder="https://example.com/download"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-help">Instructions d&apos;aide</Label>
                <Textarea
                  id="edit-help"
                  value={editVente.help}
                  onChange={(e) => setEditVente({ ...editVente, help: e.target.value })}
                  placeholder="Instructions d'installation et d'utilisation..."
                  rows={4}
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  id="edit-review"
                  type="checkbox"
                  checked={editVente.review}
                  onChange={(e) => setEditVente({ ...editVente, review: e.target.checked })}
                  className="rounded border-neutral-300"
                />
                <Label htmlFor="edit-review">A laisser un avis positif sur le serveur</Label>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={!editVente.title || !editVente.price || isSubmitting}
          >
            {isSubmitting ? 'Modification en cours...' : 'Modifier la vente'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
