"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Send, Reply, Archive } from "lucide-react";
import { Suggestion } from "@/types/suggestion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTranslations } from "@/hooks/use-translations";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCsrfToken } from "@/hooks/use-csrf";

interface DiscordEmbed {
  title?: string;
  description?: string;
  color?: string;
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

interface DraftData {
  messageType: "simple" | "embed";
  userId: string;
  simpleContent: string;
  embed: DiscordEmbed;
}

const DRAFT_STORAGE_KEY = "admin-messenger-draft";

interface AdminMessengerClientProps {
  session: any;
  initialSuggestions: Suggestion[];
}

export function AdminMessengerClient({ session, initialSuggestions }: AdminMessengerClientProps) {
  const t = useTranslations("adminMessenger");
  const { token: csrfToken } = useCsrfToken();
  const AUTO_FOOTER = t("autoFooter");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>(initialSuggestions.filter(s => !s.archived));
  const [archivedSuggestions, setArchivedSuggestions] = useState<Suggestion[]>(initialSuggestions.filter(s => s.archived));
  const [selectedSuggestionId, setSelectedSuggestionId] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<"simple" | "embed">("simple");
  const [userId, setUserId] = useState("");
  const [simpleContent, setSimpleContent] = useState("");
  const [embed, setEmbed] = useState<DiscordEmbed>({
    title: "",
    description: "",
    color: "#5865F2",
    footer: AUTO_FOOTER,
    thumbnail: "",
    image: "",
    author: {
      name: "",
      icon_url: "",
    },
    fields: []
  });

  // Charger le draft depuis localStorage au montage
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (savedDraft) {
        const draft: DraftData = JSON.parse(savedDraft);
        setMessageType(draft.messageType);
        setUserId(draft.userId || "");
        setSimpleContent(draft.simpleContent || "");
        setEmbed(draft.embed || {
          title: "",
          description: "",
          color: "#5865F2",
          footer: AUTO_FOOTER,
          thumbnail: "",
          image: "",
          author: { name: "", icon_url: "" },
          fields: []
        });
      }
    } catch (error) {
    }
  }, [AUTO_FOOTER]);

  // Sauvegarder le draft dans localStorage à chaque changement
  useEffect(() => {
    const draft: DraftData = {
      messageType,
      userId,
      simpleContent,
      embed
    };
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch (error) {
    }
  }, [messageType, userId, simpleContent, embed]);

  // Fonction pour charger les suggestions depuis l'API
  const loadSuggestions = async () => {
    try {
      const [activeResponse, archivedResponse] = await Promise.all([
        fetch("/api/admin/suggestions"),
        fetch("/api/admin/suggestions?archived=true")
      ]);
      
      if (activeResponse.ok) {
        const data = await activeResponse.json();
        setSuggestions(data.suggestions || []);
      }
      
      if (archivedResponse.ok) {
        const data = await archivedResponse.json();
        setArchivedSuggestions(data.suggestions || []);
      }
    } catch (error) {
    }
  };

  // Charger les suggestions au montage
  useEffect(() => {
    loadSuggestions();
  }, []);

  const handleAddField = () => {
    setEmbed(prev => ({
      ...prev,
      fields: [...(prev.fields || []), { name: "", value: "", inline: false }]
    }));
  };

  const handleFieldChange = (index: number, field: keyof { name: string; value: string; inline?: boolean }, value: string | boolean) => {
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

  const handleReply = (suggestion: Suggestion) => {
    setSelectedSuggestionId(suggestion.id);
    setUserId(suggestion.user_id);
    setMessageType("embed");
    setEmbed({
      title: `${t("rePrefix")} ${suggestion.subject || t("noTitle")}`,
      description: "",
      color: "#5865F2",
      footer: AUTO_FOOTER,
      thumbnail: "",
      image: "",
      author: {
        name: "",
        icon_url: "",
      },
      fields: []
    });
    // Scroll vers le formulaire
    document.getElementById("message-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleArchive = async (suggestionId: string) => {
    try {
      if (!csrfToken) {
        toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
        return;
      }
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      if (csrfToken) {
        headers['x-csrf-token'] = csrfToken;
      }
      const response = await fetch("/api/admin/suggestions", {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          id: suggestionId,
          action: "archive"
        }),
      });

      if (response.ok) {
        toast.success(t("toasts.suggestionArchived"));
        await loadSuggestions();
        if (selectedSuggestionId === suggestionId) {
          setSelectedSuggestionId(null);
        }
      } else {
        const error = await response.json();
        const errorMessage = error.error || t("toasts.errorArchiving");
        toast.error(t("toasts.errorArchivingWithMessage").replace("{{message}}", errorMessage));
      }
    } catch (error) {
      toast.error(t("toasts.errorArchiving"));
    }
  };

  const handleSendMessage = async () => {
    if (!userId || !userId.trim()) {
      toast.error(t("toasts.userIdRequired"));
      return;
    }

    if (messageType === "simple") {
      if (!simpleContent || !simpleContent.trim()) {
        toast.error(t("toasts.messageContentRequired"));
        return;
      }
    } else {
      if (!embed.title && !embed.description) {
        toast.error(t("toasts.titleOrDescriptionRequired"));
        return;
      }
    }

    // Validation des URLs
    const validateUrl = (url: string) => {
      if (!url) return true;
      try {
        new URL(url);
        return true;
      } catch {
        return false;
      }
    };

    if (embed.thumbnail && !validateUrl(embed.thumbnail)) {
      toast.error(t("toasts.invalidThumbnailUrl"));
      return;
    }

    if (embed.image && !validateUrl(embed.image)) {
      toast.error(t("toasts.invalidImageUrl"));
      return;
    }

    if (embed.author?.icon_url && !validateUrl(embed.author.icon_url)) {
      toast.error(t("toasts.invalidAvatarUrl"));
      return;
    }

    if (!csrfToken) {
      toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
      return;
    }

    setLoading(true);
    try {
      const requestBody: any = {
        userId: userId.trim(),
      };

      if (messageType === "simple") {
        // Ajouter le footer automatique au message simple
        requestBody.content = `${simpleContent}\n\n${AUTO_FOOTER}`;
      } else {
        // Préparer l'embed en filtrant les champs vides
        const cleanEmbed = {
          title: embed.title || undefined,
          description: embed.description || undefined,
          color: embed.color ? parseInt(embed.color.replace("#", ""), 16) : undefined,
          footer: embed.footer || AUTO_FOOTER, // Utiliser le footer de l'embed ou le footer automatique
          thumbnail: embed.thumbnail && embed.thumbnail.trim() !== "" ? embed.thumbnail : undefined,
          image: embed.image && embed.image.trim() !== "" ? embed.image : undefined,
          author: embed.author?.name ? {
            name: embed.author.name,
            icon_url: embed.author.icon_url && embed.author.icon_url.trim() !== "" ? embed.author.icon_url : undefined
          } : undefined,
          fields: embed.fields?.filter(f => f.name && f.value) || undefined
        };
        requestBody.embed = cleanEmbed;
      }

      const response = await fetch("/api/discord/send-dm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": csrfToken,
        },
        body: JSON.stringify(requestBody),
      });

      if (response.ok) {
        toast.success(t("toasts.messageSent"));
        
        // Archiver la suggestion si elle était sélectionnée
        if (selectedSuggestionId) {
          await handleArchive(selectedSuggestionId);
        }
        
        // Reset form et draft
        setUserId("");
        setSimpleContent("");
        setEmbed({
          title: "",
          description: "",
          color: "#5865F2",
          footer: AUTO_FOOTER,
          thumbnail: "",
          image: "",
          author: { name: "", icon_url: "" },
          fields: []
        });
        setMessageType("simple");
        setSelectedSuggestionId(null);
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } else {
        const error = await response.json();
        const errorMessage = error.error || t("toasts.errorSending");
        toast.error(t("toasts.errorSendingWithMessage").replace("{{message}}", errorMessage));
      }
    } catch (error) {
      toast.error(t("toasts.errorSending"));
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Liste des suggestions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between h-[40px]">
            <h2 className="text-xl font-semibold">{t("suggestions")}</h2>
            <Button variant="outline" size="sm" onClick={loadSuggestions}>
              {t("refresh")}
            </Button>
          </div>

          {suggestions.length === 0 ? (
            <Card>
              <CardContent>
                <p className="text-center text-muted-foreground">{t("noSuggestions")}</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {suggestions.map((suggestion) => (
                <Card 
                  key={suggestion.id}
                  className={selectedSuggestionId === suggestion.id ? "bg-muted/50 border-primary" : ""}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-base gap-2 flex items-center flex-wrap">
                          {suggestion.subject || t("noTitle")}
                          <Badge variant="outline">
                            {suggestion.type}
                          </Badge>
                          {suggestion.game && (
                            <Badge variant="secondary">{t("gameRequest")}</Badge>
                          )}
                        </CardTitle>
                        <CardDescription className="mt-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs">{t("by")} {suggestion.user_id}</span>
                          </div>
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleReply(suggestion)}
                        >
                          <Reply className="h-4 w-4 mr-1" />
                          {t("reply")}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleArchive(suggestion.id)}
                        >
                          <Archive className="h-4 w-4 mr-1" />
                          {t("archive")}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      {suggestion.game && (
                        <div>
                          <span className="font-medium">{t("game")}: </span>
                          <span className="text-muted-foreground">{suggestion.game}</span>
                        </div>
                      )}
                      <div>
                        <span className="font-medium">{t("userId")}: </span>
                        <span className="text-muted-foreground font-mono text-xs">{suggestion.user_id}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDate(suggestion.created_at)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Suggestions archivées */}
          {archivedSuggestions.length > 0 && (
            <div className="mt-8 space-y-4">
              <h2 className="text-xl font-semibold text-muted-foreground">{t("archivedSuggestions")}</h2>
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {archivedSuggestions.map((suggestion) => (
                  <Card key={suggestion.id} className="opacity-60">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-base gap-2 flex items-center flex-wrap">
                            {suggestion.subject || t("noTitle")}
                            <Badge variant="outline">
                              {suggestion.type}
                            </Badge>
                            {suggestion.game && (
                              <Badge variant="secondary">{t("gameRequest")}</Badge>
                            )}
                            <Badge variant="secondary">{t("archived")}</Badge>
                          </CardTitle>
                          <CardDescription className="mt-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              {suggestion.user_id && (
                                <span className="text-xs">{t("by")} {suggestion.user_id}</span>
                              )}
                            </div>
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm">
                        {suggestion.game && (
                          <div>
                            <span className="font-medium">{t("game")}: </span>
                            <span className="text-muted-foreground">{suggestion.game}</span>
                          </div>
                        )}
                        <div>
                          <span className="font-medium">{t("userId")}: </span>
                          <span className="text-muted-foreground font-mono text-xs">{suggestion.user_id}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {formatDate(suggestion.created_at)}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Formulaire d'envoi de message */}
        <div id="message-form" className="space-y-4">
          <div className="flex items-center justify-between h-[40px]">
            <h2 className="text-xl font-semibold">{t("sendMessage")}</h2>
          </div>
          
          <Card>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="userId">{t("form.discordUserId")}</Label>
                <Input
                  id="userId"
                  placeholder={t("form.discordUserIdPlaceholder")}
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="messageType">{t("form.messageType")}</Label>
                <Select value={messageType} onValueChange={(value: "simple" | "embed") => setMessageType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="simple">{t("form.simpleMessage")}</SelectItem>
                    <SelectItem value="embed">{t("form.embedMessage")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {messageType === "simple" ? (
                <div className="space-y-2">
                  <Label htmlFor="content">{t("form.messageContent")}</Label>
                  <Textarea
                    id="content"
                    placeholder={t("form.messageContentPlaceholder")}
                    value={simpleContent}
                    onChange={(e) => setSimpleContent(e.target.value)}
                    rows={6}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("form.footerAutoAdded")}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">{t("form.title")}</Label>
                    <Input
                      id="title"
                      placeholder={t("form.titlePlaceholder")}
                      value={embed.title}
                      onChange={(e) => setEmbed(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">{t("form.description")}</Label>
                    <Textarea
                      id="description"
                      placeholder={t("form.descriptionPlaceholder")}
                      value={embed.description}
                      onChange={(e) => setEmbed(prev => ({ ...prev, description: e.target.value }))}
                      rows={4}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="color">{t("form.color")}</Label>
                    <Input
                      id="color"
                      type="color"
                      value={embed.color}
                      onChange={(e) => setEmbed(prev => ({ ...prev, color: e.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="footer">{t("form.footer")}</Label>
                    <Input
                      id="footer"
                      placeholder={t("form.footerPlaceholder")}
                      value={embed.footer}
                      onChange={(e) => setEmbed(prev => ({ ...prev, footer: e.target.value }))}
                    />
                    <p className="text-xs text-muted-foreground">
                      {t("form.footerDefaultUsed")}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="thumbnail">{t("form.thumbnailUrl")}</Label>
                    <Input
                      id="thumbnail"
                      type="url"
                      placeholder={t("form.thumbnailUrlPlaceholder")}
                      value={embed.thumbnail}
                      onChange={(e) => setEmbed(prev => ({ ...prev, thumbnail: e.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="image">{t("form.imageUrl")}</Label>
                    <Input
                      id="image"
                      type="url"
                      placeholder={t("form.imageUrlPlaceholder")}
                      value={embed.image}
                      onChange={(e) => setEmbed(prev => ({ ...prev, image: e.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>{t("form.author")}</Label>
                    <div className="space-y-2">
                      <Input
                        placeholder={t("form.authorNamePlaceholder")}
                        value={embed.author?.name || ""}
                        onChange={(e) => setEmbed(prev => ({ 
                          ...prev, 
                          author: { ...prev.author, name: e.target.value } 
                        }))}
                      />
                      <Input
                        placeholder={t("form.authorAvatarPlaceholder")}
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
                      <Label>{t("form.fields")}</Label>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm"
                        onClick={handleAddField}
                      >
                        {t("form.addField")}
                      </Button>
                    </div>
                    {embed.fields?.map((field, index) => (
                      <div key={index} className="border rounded-md p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{t("form.field")} {index + 1}</span>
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
                          placeholder={t("form.fieldNamePlaceholder")}
                          value={field.name}
                          onChange={(e) => handleFieldChange(index, 'name', e.target.value)}
                        />
                        <Textarea
                          placeholder={t("form.fieldValuePlaceholder")}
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
                          <span className="text-sm">{t("form.inline")}</span>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button 
                onClick={handleSendMessage}
                disabled={loading}
                className="w-full flex items-center gap-2"
              >
                <Send className="h-4 w-4" />
                {loading ? t("form.sending") : t("form.send")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
