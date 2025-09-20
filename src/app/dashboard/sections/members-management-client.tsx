"use client";

import React, { useEffect, useState, useRef, Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { TrashIcon, MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import { APIMember, MembersManagementClientProps } from "@/types/members-management";

const MembersManagementContent: React.FC<MembersManagementClientProps> = ({ userRoles }) => {
  const isAdmin = userRoles.isAdmin;
  
  const [members, setMembers] = useState<APIMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openInfoDialog, setOpenInfoDialog] = useState(false);
  const [selectedMember, setSelectedMember] = useState<APIMember | null>(null);
  
  const [username, setUsername] = useState("");
  
  // Cache persistant pour les infos Discord
  const discordCache = useRef<Record<string, APIMember['discord_info']>>({});

  useEffect(() => {
    if (!isAdmin) return;
    fetchMembers();
  }, [isAdmin]);

  const populateDiscordInfo = async (username: string): Promise<any> => {
    // Vérifier le cache d'abord
    if (discordCache.current[username]) {
      return discordCache.current[username];
    }
    
    try {
      const response = await fetch(`https://discord-lookup-api-beta-ten.vercel.app/v1/user/${username}`);
      if (!response.ok) {
        return null;
      }

      const discordData = await response.json();

      const formattedData = {
        id: discordData.id,
        username: discordData.username,
        global_name: discordData.global_name,
        avatar: discordData.avatar,
        banner_color: discordData.banner?.color || null,
        accent_color: discordData.accent_color,
        badges: discordData.badges || [],
        created_at: discordData.created_at,
        discriminator: discordData.raw?.discriminator || "0",
        clan: discordData.raw?.clan || null,
        primary_guild: discordData.raw?.primary_guild || null,
        raw: discordData.raw
      };

      // Mettre en cache
      discordCache.current[username] = formattedData;
      return formattedData;

    } catch (error) {
      return null;
    }
  };

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const response = await fetch("https://api-hackoncod.vercel.app/api/users-sales");
      if (!response.ok) throw new Error("Erreur de chargement");
      const data = await response.json();
      
      // Charger séquentiellement tous les utilisateurs Discord dans le cache
      for (const member of data as APIMember[]) {
        if (!discordCache.current[member.name]) {
          await populateDiscordInfo(member.name);
          await sleep(100); // Délai entre les appels
        }
      }
      
      // Maintenant que le cache est plein, créer les membres avec les infos du cache
      const populatedMembers: APIMember[] = data.map((member: APIMember) => {
        const discordInfo = discordCache.current[member.name];
        return {
          ...member,
          discord_info: discordInfo || undefined,
          discord_id: discordInfo?.id || undefined
        };
      });
      
      setMembers(populatedMembers);
      
    } catch (error) {
      console.error('Erreur lors du chargement des membres:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      setError(errorMessage);
      toast.error("Erreur lors du chargement des membres");
      setMembers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async (input: string) => {
    if (!input.trim()) {
      toast.error("Le nom d'utilisateur est requis");
      return;
    }

    try {
      const response = await fetch("https://api-hackoncod.vercel.app/api/users-sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: input.trim(),
          added_by: "Admin" // Simplifié pour l'exemple
        }),
      });

      if (!response.ok) throw new Error("Erreur lors de l'ajout");
      
      toast.success("Membre ajouté avec succès");
      setOpenAddDialog(false);
      resetForm();
      fetchMembers();
    } catch (error) {
      toast.error("Impossible d'ajouter le membre");
    }
  };

  const handleDeleteMember = async (id: number) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce membre ?")) return;

    try {
      const response = await fetch(`https://api-hackoncod.vercel.app/api/users-sales/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Erreur lors de la suppression");
      
      toast.success("Membre supprimé avec succès");
      fetchMembers();
    } catch (error) {
      toast.error("Impossible de supprimer le membre");
    }
  };

  const openInfo = (member: APIMember) => {
    setSelectedMember(member);
    setOpenInfoDialog(true);
  };

  const resetForm = () => {
    setUsername("");
  };

  if (!isAdmin) {
    return (
      <div className="p-6">
        <p className="text-sm text-muted-foreground">Accès refusé.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center space-y-4">
          <p className="text-red-500">Une erreur est survenue lors du chargement des données.</p>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button onClick={() => {
            setError(null);
            fetchMembers();
          }}>
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-neutral-700 rounded w-1/4"></div>
          <div className="space-y-2">
            <div className="h-4 bg-neutral-700 rounded"></div>
            <div className="h-4 bg-neutral-700 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center">
        
        <Dialog open={openAddDialog} onOpenChange={setOpenAddDialog}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <PlusIcon className="h-4 w-4 mr-2" />
              Ajouter un membre
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Ajouter un nouveau membre</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div>
                <Label htmlFor="username">ID Discord</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="979889668818628608"
                  className="mt-2"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setOpenAddDialog(false)}>
                  Annuler
                </Button>
                <Button onClick={() => handleAddMember(username)}>Ajouter</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
        <CardHeader>
          <CardTitle>Liste des Membres</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Membre</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Discord ID</TableHead>
                <TableHead>Ajouté par</TableHead>
                <TableHead>Date d&apos;ajout</TableHead>
                <TableHead>Compte créé le</TableHead>
                <TableHead>Flags</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id} className="hover:bg-neutral-200 dark:hover:bg-neutral-900/50">
                  <TableCell className="font-mono text-sm">#{member.id}</TableCell>
                  <TableCell>
                    {(() => {
                      const discordInfo = member.discord_info || discordCache.current[member.name];
                      return discordInfo ? (
                        <div className="flex items-center gap-2">
                          {discordInfo.avatar && (
                            <img
                              src={discordInfo.avatar.link}
                              alt="Avatar"
                              className="w-6 h-6 rounded-full"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-medium truncate">
                              {discordInfo.global_name || discordInfo.username}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm">{member.name}</span>
                      );
                    })()}
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-mono">
                      {(() => {
                        const discordInfo = member.discord_info || discordCache.current[member.name];
                        return discordInfo?.username || "Non trouvé";
                      })()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-mono">
                      {(() => {
                        const discordInfo = member.discord_info || discordCache.current[member.name];
                        return discordInfo?.id || member.name;
                      })()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">{member.added_by}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">
                      {new Date(member.added_at).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric'
                      })}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">
                      {member.discord_info?.created_at && new Date(member.discord_info.created_at).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric'
                      }) || "Date inconnue"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">
                      {member.discord_info?.raw?.flags || "Aucun"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => openInfo(member)}
                      className="h-8 w-8 p-0"
                    >
                      <MagnifyingGlassIcon className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => handleDeleteMember(member.id)}
                      className="h-8 w-8 p-0"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={openInfoDialog} onOpenChange={setOpenInfoDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selectedMember?.discord_info?.avatar && (
                <img 
                  src={selectedMember.discord_info.avatar.link} 
                  alt={`Avatar de ${selectedMember?.name}`}
                  className="w-10 h-10 rounded-full"
                />
              )}
              Informations Discord - {selectedMember?.name}
            </DialogTitle>
          </DialogHeader>
          
          {selectedMember?.discord_info ? (
            <div className="space-y-6">
              {/* Informations de base */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Nom d&apos;utilisateur</Label>
                  <p className="text-sm">{selectedMember.discord_info.username}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Nom global</Label>
                  <p className="text-sm">{selectedMember.discord_info.global_name}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Discriminateur</Label>
                  <p className="text-sm">#{selectedMember.discord_info.discriminator}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">ID Discord</Label>
                  <p className="text-sm font-mono">{selectedMember.discord_info.id}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Flags publics</Label>
                  <p className="text-sm">{selectedMember.discord_info.raw?.public_flags || 'Aucun'}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Avatar animé</Label>
                  <p className="text-sm">{selectedMember.discord_info.avatar?.is_animated ? 'Oui' : 'Non'}</p>
                </div>
              </div>

              {/* Avatar et décoration */}
              {selectedMember.discord_info.avatar && (
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-muted-foreground">Avatar</Label>
                  <div className="flex items-center gap-4">
                    <img 
                      src={selectedMember.discord_info.avatar.link} 
                      alt="Avatar"
                      className="w-12 h-12 rounded-full"
                    />
                    <div className="space-y-1 text-xs">
                      <div>ID: {selectedMember.discord_info.avatar.id}</div>
                      <div>Animé: {selectedMember.discord_info.avatar.is_animated ? 'Oui' : 'Non'}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Couleurs */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-muted-foreground">Couleurs</Label>
                <div className="grid grid-cols-2 gap-4">
                  {selectedMember.discord_info.banner_color ? (
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Couleur de bannière</Label>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-6 h-6 rounded border"
                          style={{ backgroundColor: selectedMember.discord_info.banner_color }}
                        ></div>
                        <span className="text-sm font-mono">{selectedMember.discord_info.banner_color}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Couleur de bannière</Label>
                      <span className="text-xs text-neutral-700">Aucune couleur</span>
                    </div>
                  )}
                  
                  {selectedMember.discord_info.accent_color ? (
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Couleur d&apos;accent</Label>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-6 h-6 rounded border"
                          style={{ backgroundColor: `#${selectedMember.discord_info.accent_color}` }}
                        ></div>
                        <span className="text-sm font-mono">#{selectedMember.discord_info.accent_color}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Couleur d&apos;accent</Label>
                      <span className="text-xs text-neutral-700">Aucune couleur</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Badges */}
              {selectedMember.discord_info.badges && selectedMember.discord_info.badges.length > 0 && (
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-muted-foreground">Badges</Label>
                  <div className="space-y-2">
                    {selectedMember.discord_info.badges.map((badge: any, index) => {											
                      return (
                        <Badge 
                          key={index}
                        >
                          {badge}
                        </Badge>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Informations de création */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-muted-foreground">Informations de création</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Compte créé le</Label>
                    <p className="text-sm">
                      {selectedMember.discord_info.created_at ? 
                        new Date(selectedMember.discord_info.created_at).toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : 'Date inconnue'
                      }
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Clan</Label>
                    <p className="text-sm">
                      {typeof selectedMember.discord_info.clan === 'string' 
                        ? selectedMember.discord_info.clan 
                        : 'Aucun'
                      }
                    </p>
                  </div>
                </div>
              </div>

              {/* Serveur principal */}
              {selectedMember.discord_info.primary_guild && (
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-muted-foreground">Serveur principal</Label>
                  <div className="p-3 border rounded text-xs bg-neutral-50 dark:bg-neutral-800">
                    {typeof selectedMember.discord_info.primary_guild === 'string' ? (
                      <p className="text-sm">{selectedMember.discord_info.primary_guild}</p>
                    ) : (
                      <div>
                        <div className="font-medium text-blue-600 dark:text-blue-400 mb-1">
                          {(selectedMember.discord_info.primary_guild as { tag?: string })?.tag || 'Serveur'}
                        </div>
                        <div className="text-muted-foreground text-xs">
                          {(selectedMember.discord_info.primary_guild as { identity_guild_id?: string })?.identity_guild_id && (
                            <div>ID: {(selectedMember.discord_info.primary_guild as { identity_guild_id?: string }).identity_guild_id}</div>
                          )}
                          {(selectedMember.discord_info.primary_guild as { identity_enabled?: boolean })?.identity_enabled !== undefined && (
                            <div>Activé: {(selectedMember.discord_info.primary_guild as { identity_enabled?: boolean })?.identity_enabled ? 'Oui' : 'Non'}</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Aucune information Discord disponible pour ce membre.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export function MembersManagementClient({ userRoles }: MembersManagementClientProps) {
  return (
    <Suspense fallback={
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-neutral-700 rounded w-1/4"></div>
          <div className="space-y-2">
            <div className="h-4 bg-neutral-700 rounded"></div>
            <div className="h-4 bg-neutral-700 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    }>
      <MembersManagementContent userRoles={userRoles} />
    </Suspense>
  );
}
