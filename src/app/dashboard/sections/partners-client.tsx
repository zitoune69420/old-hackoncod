"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { PaperAirplaneIcon } from "@heroicons/react/24/outline";

interface DiscordEmbed {
    title: string;
    description: string;
    color: string;
    footer?: string;
    thumbnail?: string;
    image?: string;
    author?: {
        name?: string;
        icon_url?: string;
    };
    fields?: {
        name: string;
        value: string;
        inline?: boolean;
    }[];
}

type EmbedField = NonNullable<DiscordEmbed['fields']>[0];

interface MessageHistory {
    id: string;
    title: string;
    description: string;
    timestamp: Date;
    status: 'success' | 'error';
}

interface PartnersClientProps {
  userRoles: {
    isAdmin: boolean;
    isVip: boolean;
    isPartner: boolean;
  };
}

export default function PartnersClient({ userRoles }: PartnersClientProps) {
    const [loading, setLoading] = useState(false);
    const [messageHistory, setMessageHistory] = useState<MessageHistory[]>([]);
    const [mentionEveryone, setMentionEveryone] = useState(false);
    const [selectedPartner, setSelectedPartner] = useState("infarcted");
    
    // Charger l'historique depuis localStorage au démarrage
    useEffect(() => {
        const savedHistory = localStorage.getItem('discord-message-history');
        if (savedHistory) {
            try {
                const parsedHistory = JSON.parse(savedHistory).map((msg: MessageHistory) => ({
                    ...msg,
                    timestamp: new Date(msg.timestamp)
                }));
                setMessageHistory(parsedHistory);
            } catch (error) {
                console.error('Erreur lors du chargement de l\'historique:', error);
            }
        }
    }, []);

    // Sauvegarder l'historique dans localStorage quand il change
    useEffect(() => {
        if (messageHistory.length > 0) {
            localStorage.setItem('discord-message-history', JSON.stringify(messageHistory));
        }
    }, [messageHistory]);
    
    const [embed, setEmbed] = useState<DiscordEmbed>({
        title: "",
        description: "",
        color: "#5865F2",
        footer: "",
        thumbnail: "",
        image: "",
        author: {
            name: "",
            icon_url: "",
        },
        fields: []
    });

    const handleAddField = () => {
        setEmbed(prev => ({
            ...prev,
            fields: [...(prev.fields || []), { name: "", value: "", inline: false }]
        }));
    };

    const handleFieldChange = (index: number, field: keyof EmbedField, value: string | boolean) => {
        setEmbed(prev => ({
            ...prev,
            fields: prev.fields?.map((f, i) => 
                i === index ? { ...f, [field]: value } : f
            ) || []
        }));
    };

    const handleRemoveField = (index: number) => {
        setEmbed(prev => ({
            ...prev,
            fields: prev.fields?.filter((_, i) => i !== index) || []
        }));
    };

    const handleSendEmbed = async () => {
        if (!embed.title && !embed.description) {
            toast.error("Titre ou description requis");
            return;
        }

        // Validation des URLs
        const validateUrl = (url: string) => {
            if (!url) return true; // URL vide est OK
            try {
                new URL(url);
                return true;
            } catch {
                return false;
            }
        };

        if (embed.thumbnail && !validateUrl(embed.thumbnail)) {
            toast.error("URL de thumbnail invalide");
            return;
        }

        if (embed.image && !validateUrl(embed.image)) {
            toast.error("URL d'image invalide");
            return;
        }

        if (embed.author?.icon_url && !validateUrl(embed.author.icon_url)) {
            toast.error("URL d'avatar invalide");
            return;
        }

        setLoading(true);
        try {
            // Préparer l'embed en filtrant les champs vides
            const cleanEmbed = {
                title: embed.title || undefined,
                description: embed.description || undefined,
                color: parseInt(embed.color.replace("#", ""), 16),
                footer: embed.footer || undefined,
                thumbnail: embed.thumbnail && embed.thumbnail.trim() !== "" ? embed.thumbnail : undefined,
                image: embed.image && embed.image.trim() !== "" ? embed.image : undefined,
                author: embed.author?.name ? {
                    name: embed.author.name,
                    icon_url: embed.author.icon_url && embed.author.icon_url.trim() !== "" ? embed.author.icon_url : undefined
                } : undefined,
                fields: embed.fields?.filter(f => f.name && f.value) || undefined
            };

            const requestBody = {
                content: mentionEveryone ? "@everyone" : undefined,
                partner: userRoles.isAdmin ? selectedPartner : undefined,
                embed: cleanEmbed
            };

            const response = await fetch("/api/discord/send-embed", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(requestBody),
            });

            if (response.ok) {
                toast.success("Message envoyé avec succès!");
                
                // Ajouter à l'historique
                setMessageHistory(prev => [{
                    id: Date.now().toString(),
                    title: embed.title || "Message sans titre",
                    description: embed.description || "Message sans description",
                    timestamp: new Date(),
                    status: 'success'
                }, ...prev]);
                
                // Reset form
                setEmbed({
                    title: "",
                    description: "",
                    color: "#5865F2",
                    footer: "",
                    thumbnail: "",
                    image: "",
                    author: { name: "", icon_url: "" },
                    fields: []
                });
                setMentionEveryone(false);
                setSelectedPartner("infarcted");
            } else {
                const error = await response.json();
                toast.error(`Erreur: ${error.message || "Erreur lors de l'envoi"}`);
                
                // Ajouter à l'historique même en cas d'erreur
                setMessageHistory(prev => [{
                    id: Date.now().toString(),
                    title: embed.title || "Message sans titre",
                    description: embed.description || "Message sans description",
                    timestamp: new Date(),
                    status: 'error'
                }, ...prev]);
            }
        } catch (error) {
            toast.error("Erreur lors de l'envoi du message");
        } finally {
            setLoading(false);
        }
    };

    if (!userRoles.isPartner && !userRoles.isAdmin) {
        return (
            <div className="space-y-6">
                <div className="flex flex-col items-center justify-center py-12">
                    <h1 className="text-2xl font-bold mb-4">Accès refusé</h1>
                    <p className="text-center text-muted-foreground">
                        Vous devez être un partenaire ou un administrateur pour accéder à cette section.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1">
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold">Créer un message</h2>
                        
                        {userRoles.isAdmin && (
                            <div className="space-y-2">
                                <Label htmlFor="partner">Partenaire</Label>
                                <Select value={selectedPartner} onValueChange={setSelectedPartner}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="infarcted">Infarcted</SelectItem>
                                        <SelectItem value="amibot">Amibot</SelectItem>
                                        <SelectItem value="guysmodz">Guyzmods</SelectItem>
                                        <SelectItem value="nolove">nolove</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        
                        <div className="space-y-2">
                            <Label htmlFor="title">Titre</Label>
                            <Input
                                id="title"
                                placeholder="Titre du message"
                                value={embed.title}
                                onChange={(e) => setEmbed(prev => ({ ...prev, title: e.target.value }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                placeholder="Description du message"
                                value={embed.description}
                                onChange={(e) => setEmbed(prev => ({ ...prev, description: e.target.value }))}
                                rows={4}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="color">Couleur</Label>
                            <Input
                                id="color"
                                type="color"
                                value={embed.color}
                                onChange={(e) => setEmbed(prev => ({ ...prev, color: e.target.value }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    checked={mentionEveryone}
                                    onChange={(e) => setMentionEveryone(e.target.checked)}
                                />
                                <span className="text-sm">Mentionner @everyone</span>
                            </label>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="footer">Footer</Label>
                            <Input
                                id="footer"
                                placeholder="Texte du footer"
                                value={embed.footer}
                                onChange={(e) => setEmbed(prev => ({ ...prev, footer: e.target.value }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="thumbnail">URL Thumbnail</Label>
                            <Input
                                id="thumbnail"
                                type="url"
                                placeholder="https://..."
                                value={embed.thumbnail}
                                onChange={(e) => setEmbed(prev => ({ ...prev, thumbnail: e.target.value }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="image">URL Image</Label>
                            <Input
                                id="image"
                                type="url"
                                placeholder="https://..."
                                value={embed.image}
                                onChange={(e) => setEmbed(prev => ({ ...prev, image: e.target.value }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Auteur</Label>
                            <div className="space-y-2">
                                <Input
                                    placeholder="Nom de l'auteur"
                                    value={embed.author?.name || ""}
                                    onChange={(e) => setEmbed(prev => ({ 
                                        ...prev, 
                                        author: { ...prev.author, name: e.target.value } 
                                    }))}
                                />
                                <Input
                                    placeholder="Avatar URL"
                                    value={embed.author?.icon_url || ""}
                                    onChange={(e) => setEmbed(prev => ({ 
                                        ...prev, 
                                        author: { ...prev.author, icon_url: e.target.value } 
                                    }))}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>Champs</Label>
                                <Button 
                                    type="button" 
                                    variant="outline" 
                                    size="sm"
                                    onClick={handleAddField}
                                >
                                    Ajouter
                                </Button>
                            </div>
                            {embed.fields?.map((field, index) => (
                                <div key={index} className="border rounded-md p-3 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium">Champ {index + 1}</span>
                                        <Button 
                                            type="button" 
                                            variant="destructive" 
                                            size="sm"
                                            onClick={() => handleRemoveField(index)}
                                        >
                                            ×
                                        </Button>
                                    </div>
                                    <Input
                                        placeholder="Nom du champ"
                                        value={field.name}
                                        onChange={(e) => handleFieldChange(index, 'name', e.target.value)}
                                    />
                                    <Textarea
                                        placeholder="Valeur du champ"
                                        value={field.value}
                                        onChange={(e) => handleFieldChange(index, 'value', e.target.value)}
                                        rows={2}
                                    />
                                    <label className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            checked={field.inline || false}
                                            onChange={(e) => handleFieldChange(index, 'inline', e.target.checked)}
                                        />
                                        <span className="text-sm">Inline</span>
                                    </label>
                                </div>
                            ))}
                        </div>

                        <Button 
                            onClick={handleSendEmbed}
                            disabled={loading}
                            className="w-full flex items-center gap-2"
                        >
                            <PaperAirplaneIcon className="h-4 w-4" />
                            {loading ? "Envoi..." : "Envoyer"}
                        </Button>
                    </div>
                </div>

                <div className="lg:col-span-2">
                    <div className="space-y-6">
                        {/* Section Prévisualisation */}
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold">Prévisualisation</h2>
                            {mentionEveryone && (
                                <div className="mb-2 text-blue-500 text-sm font-medium">
                                    @everyone
                                </div>
                            )}
                            
                            <div 
                                className="border-l-4 p-4 bg-neutral-50 dark:bg-neutral-900 rounded-md relative"
                                style={{ borderColor: embed.color }}
                            >
                                {embed.thumbnail && (
                                    <img 
                                        src={embed.thumbnail} 
                                        alt="Thumbnail" 
                                        className="absolute top-4 right-4 w-20 h-20 object-cover rounded"
                                    />
                                )}
                                
                                <div className={embed.thumbnail ? "pr-24 min-h-[5rem]" : ""}>
                                    {embed.author?.name && (
                                        <div className="flex items-center gap-2 mb-2">
                                            {embed.author.icon_url && (
                                                <img 
                                                    src={embed.author.icon_url} 
                                                    alt="Author" 
                                                    className="w-5 h-5 rounded-full"
                                                />
                                            )}
                                            <span className="text-sm font-medium">{embed.author.name}</span>
                                        </div>
                                    )}
                                    
                                    {embed.title && (
                                        <h3 className="font-semibold text-lg mb-2">{embed.title}</h3>
                                    )}
                                    
                                    {embed.description && (
                                        <p className="text-sm mb-2 whitespace-pre-wrap">{embed.description}</p>
                                    )}
                                    
                                    {embed.fields?.filter(f => f.name && f.value).map((field, index) => (
                                        <div key={index} className="mb-2">
                                            <div className="font-medium text-sm">{field.name}</div>
                                            <div className="text-sm text-neutral-600 dark:text-neutral-400 whitespace-pre-wrap">
                                                {field.value}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                
                                {embed.image && (
                                    <img 
                                        src={embed.image} 
                                        alt="Embed" 
                                        className="max-w-full h-auto rounded mt-2"
                                    />
                                )}
                                
                                {embed.footer && (
                                    <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-2">
                                        {embed.footer}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Section Historique */}
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold">Historique des messages</h2>

                            {messageHistory.length === 0 ? (
                                <p className="text-muted-foreground">Aucun message envoyé pour le moment.</p>
                            ) : (
                                <div className="space-y-3 max-h-96 overflow-y-auto">
                                    {messageHistory.map((message) => (
                                        <div key={message.id} className="border rounded-lg p-4 bg-neutral-50 dark:bg-neutral-900">
                                            <div className="flex items-center justify-between mb-2">
                                                <h3 className="font-medium">{message.title}</h3>
                                                <div className="flex items-center gap-2">
                                                    <span className={`px-2 py-1 text-xs rounded-full ${
                                                        message.status === 'success' 
                                                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                                                            : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                                                    }`}>
                                                        {message.status === 'success' ? 'Envoyé' : 'Erreur'}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {message.timestamp.toLocaleString('fr-FR')}
                                                    </span>
                                                </div>
                                            </div>
                                            <p className="text-sm text-muted-foreground">{message.description}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
