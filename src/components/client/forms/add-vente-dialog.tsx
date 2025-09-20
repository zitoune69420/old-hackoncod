"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NewVenteForm, AvailableUser } from "@/types/products-sales";

interface AddVenteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddVente: (vente: NewVenteForm) => Promise<void>;
  availableUsers: AvailableUser[];
  loadingUsers: boolean;
}

export function AddVenteDialog({ 
  open, 
  onOpenChange, 
  onAddVente, 
  availableUsers, 
  loadingUsers 
}: AddVenteDialogProps) {
  const [newVente, setNewVente] = useState<NewVenteForm>({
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

  const resetForm = () => {
    setNewVente({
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
  };

  const handleSubmit = async () => {
    if (!newVente.title || !newVente.price) return;
    
    setIsSubmitting(true);
    try {
      await onAddVente(newVente);
      resetForm();
      onOpenChange(false);
    } catch (error) {
      console.error('Error adding vente:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Ajouter une nouvelle vente</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 flex-1 overflow-y-auto pr-2">
          {/* Informations générales */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Informations générales</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">Titre *</Label>
                <Input
                  id="title"
                  value={newVente.title}
                  onChange={(e) => setNewVente({ ...newVente, title: e.target.value })}
                  placeholder="Titre de la vente"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Type *</Label>
                <Select value={newVente.type} onValueChange={(value: 'compte' | 'cheat') => setNewVente({ ...newVente, type: value })}>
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
                <Label htmlFor="price">Prix de vente (€) *</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  value={newVente.price}
                  onChange={(e) => setNewVente({ ...newVente, price: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price_without_benefit">Prix sans bénéfice (€)</Label>
                <Input
                  id="price_without_benefit"
                  type="number"
                  step="0.01"
                  value={newVente.price_without_benefit}
                  onChange={(e) => setNewVente({ ...newVente, price_without_benefit: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="buy_by">Acheteur</Label>
              <Select
                value={newVente.buy_by || "none"}
                onValueChange={(value) => setNewVente({ ...newVente, buy_by: value === "none" ? "" : value })}
                disabled={loadingUsers}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={loadingUsers ? "Chargement..." : "Sélectionner un acheteur"}>
                    {(() => {
                      if (newVente.buy_by && newVente.buy_by !== "none") {
                        const selectedUser = availableUsers.find(user => user.name === newVente.buy_by);
                        if (selectedUser?.discord_info) {
                          return (
                            <div className="flex items-center gap-2">
                              {selectedUser.discord_info.avatar && (
                                <img
                                  src={selectedUser.discord_info.avatar.link}
                                  alt={`Avatar de ${selectedUser.discord_info.global_name || selectedUser.discord_info.username}`}
                                  className="w-4 h-4 rounded-full"
                                />
                              )}
                              <span>
                                {selectedUser.discord_info.global_name || selectedUser.discord_info.username}
                              </span>
                            </div>
                          );
                        }
                        return selectedUser?.name || newVente.buy_by;
                      }
                      return null;
                    })()}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Aucun acheteur</SelectItem>
                  {availableUsers.map((user) => (
                    <SelectItem key={user.id} value={user.name}>
                      <div className="flex items-center gap-2">
                        {user.discord_info?.avatar ? (
                          <img
                            src={user.discord_info.avatar.link}
                            alt={`Avatar de ${user.discord_info.global_name || user.discord_info.username}`}
                            className="w-5 h-5 rounded-full"
                          />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-neutral-600 flex items-center justify-center">
                            <span className="text-xs text-neutral-300">?</span>
                          </div>
                        )}
                        <span>
                          {user.discord_info ? (
                            user.discord_info.global_name || user.discord_info.username
                          ) : (
                            user.name
                          )}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={newVente.notes}
                onChange={(e) => setNewVente({ ...newVente, notes: e.target.value })}
                placeholder="Notes optionnelles..."
                rows={3}
              />
            </div>
          </div>

          {/* Détails selon le type */}
          {newVente.type === 'compte' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Détails du compte</h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newVente.email}
                    onChange={(e) => setNewVente({ ...newVente, email: e.target.value })}
                    placeholder="email@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login">Login *</Label>
                  <Input
                    id="login"
                    value={newVente.login}
                    onChange={(e) => setNewVente({ ...newVente, login: e.target.value })}
                    placeholder="Nom d'utilisateur"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="old_mdp">Ancien mot de passe *</Label>
                  <Input
                    id="old_mdp"
                    value={newVente.old_mdp}
                    onChange={(e) => setNewVente({ ...newVente, old_mdp: e.target.value })}
                    placeholder="Ancien mot de passe"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new_mdp">Nouveau mot de passe *</Label>
                  <Input
                    id="new_mdp"
                    value={newVente.new_mdp}
                    onChange={(e) => setNewVente({ ...newVente, new_mdp: e.target.value })}
                    placeholder="Nouveau mot de passe"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="secret">Question secrète *</Label>
                  <Input
                    id="secret"
                    value={newVente.secret}
                    onChange={(e) => setNewVente({ ...newVente, secret: e.target.value })}
                    placeholder="Question secrète"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="balance">Solde (€)</Label>
                  <Input
                    id="balance"
                    type="number"
                    step="0.01"
                    value={newVente.balance}
                    onChange={(e) => setNewVente({ ...newVente, balance: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="level">Niveau</Label>
                  <Input
                    id="level"
                    type="number"
                    value={newVente.level}
                    onChange={(e) => setNewVente({ ...newVente, level: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="country">Pays</Label>
                  <Input
                    id="country"
                    value={newVente.country}
                    onChange={(e) => setNewVente({ ...newVente, country: e.target.value })}
                    placeholder="Pays"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="region">Région</Label>
                  <Input
                    id="region"
                    value={newVente.region}
                    onChange={(e) => setNewVente({ ...newVente, region: e.target.value })}
                    placeholder="Région"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="origin">Origine</Label>
                <Select value={newVente.origin} onValueChange={(value) => setNewVente({ ...newVente, origin: value })}>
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
                  <Label htmlFor="last_activity">Dernière activité</Label>
                  <Input
                    id="last_activity"
                    type="date"
                    value={newVente.last_activity}
                    onChange={(e) => setNewVente({ ...newVente, last_activity: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register_date">Date d&apos;inscription</Label>
                  <Input
                    id="register_date"
                    type="date"
                    value={newVente.register_date}
                    onChange={(e) => setNewVente({ ...newVente, register_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="friends">Nombre d&apos;amis</Label>
                  <Input
                    id="friends"
                    type="number"
                    value={newVente.friends}
                    onChange={(e) => setNewVente({ ...newVente, friends: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="total_games">Nombre de jeux</Label>
                  <Input
                    id="total_games"
                    type="number"
                    value={newVente.total_games}
                    onChange={(e) => setNewVente({ ...newVente, total_games: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="total_skins">Nombre de skins</Label>
                  <Input
                    id="total_skins"
                    type="number"
                    value={newVente.total_skins}
                    onChange={(e) => setNewVente({ ...newVente, total_skins: e.target.value })}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  id="two_fa"
                  type="checkbox"
                  checked={newVente.two_fa}
                  onChange={(e) => setNewVente({ ...newVente, two_fa: e.target.checked })}
                  className="rounded border-neutral-300"
                />
                <Label htmlFor="two_fa">Authentification à deux facteurs activée</Label>
              </div>
            </div>
          )}

          {newVente.type === 'cheat' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Détails du cheat</h3>

              <div className="space-y-2">
                <Label htmlFor="cheat_key">Clé d&apos;activation *</Label>
                <Input
                  id="cheat_key"
                  value={newVente.cheat_key}
                  onChange={(e) => setNewVente({ ...newVente, cheat_key: e.target.value })}
                  placeholder="Clé d&apos;activation du cheat"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="link">Lien de téléchargement *</Label>
                <Input
                  id="link"
                  type="url"
                  value={newVente.link}
                  onChange={(e) => setNewVente({ ...newVente, link: e.target.value })}
                  placeholder="https://example.com/download"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="help">Instructions d&apos;aide</Label>
                <Textarea
                  id="help"
                  value={newVente.help}
                  onChange={(e) => setNewVente({ ...newVente, help: e.target.value })}
                  placeholder="Instructions d&apos;installation et d&apos;utilisation..."
                  rows={4}
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  id="review"
                  type="checkbox"
                  checked={newVente.review}
                  onChange={(e) => setNewVente({ ...newVente, review: e.target.checked })}
                  className="rounded border-neutral-300"
                />
                <Label htmlFor="review">A laisser un avis positif sur le serveur</Label>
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
            disabled={!newVente.title || !newVente.price || isSubmitting}
          >
            {isSubmitting ? 'Ajout en cours...' : 'Ajouter la vente'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
