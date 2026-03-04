"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Discussion } from "@/types/discussion";
import ReactMarkdown from "react-markdown";
import { useTranslations } from "@/hooks/use-translations";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { UserInfo } from "./home-client";

interface ForumClientProps {
  discussions: Discussion[];
  user?: { name?: string | null; email?: string | null; image?: string | null };
  currentUserId?: string | null;
  isAdmin: boolean;
  isVip: boolean;
  isPartner: boolean;
}

type ForumUserProfile = {
  id: string;
  username: string;
  avatarUrl?: string | null;
  isAdmin?: boolean;
  isVip?: boolean;
  isPartner?: boolean;
  isSemiVip?: boolean;
};

export const ForumClient: React.FC<ForumClientProps> = ({
  discussions,
  user,
  currentUserId,
  isAdmin,
  isVip,
  isPartner,
}) => {
  const t = useTranslations("forum");
  const [selectedDiscussion, setSelectedDiscussion] = useState<Discussion | null>(null);
  const [authorProfile, setAuthorProfile] = useState<ForumUserProfile | null>(null);
  const [commentProfiles, setCommentProfiles] = useState<Record<string, ForumUserProfile>>({});
  const fetchingCommentProfiles = useRef<Set<string>>(new Set());
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  type CommentItem = { id: string; user_id: string | null; content: string; created_at?: string; parent_id?: string | null };
  type CommentNode = CommentItem & { children: CommentNode[] };

  const buildCommentTree = (flat: CommentItem[]): CommentNode[] => {
    const byId = new Map<string, CommentNode>();
    flat.forEach((c) => byId.set(c.id, { ...c, children: [] }));
    const roots: CommentNode[] = [];
    flat.forEach((c) => {
      const node = byId.get(c.id)!;
      const parentId = c.parent_id ?? null;
      if (!parentId) {
        roots.push(node);
      } else {
        const parent = byId.get(parentId);
        if (parent) parent.children.push(node);
        else roots.push(node);
      }
    });
    roots.sort((a, b) => (a.created_at || "").localeCompare(b.created_at || ""));
    byId.forEach((node) => {
      node.children.sort((a, b) => (a.created_at || "").localeCompare(b.created_at || ""));
    });
    return roots;
  };

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");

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

  const handleDiscussionClick = (discussionId: string) => {
    playSound("click");
    const discussion = discussions.find((d) => d.id === discussionId);
    if (discussion) {
      setSelectedDiscussion(discussion);
      setIsEditing(false);
      setEditContent(discussion.content || "");
      toast.success(t("toasts.discussionOpened"));
      playSound("success");
    }
  };

  const renderDiscussionCard = (discussion: Discussion) => (
    <Card
      key={discussion.id}
      className="cursor-pointer hover:bg-accent transition-colors rounded-xl"
      onClick={() => handleDiscussionClick(discussion.id)}
    >
      <CardHeader>
        <h3 className="text-lg font-semibold truncate">
          {discussion.title}
        </h3>
        <p className="text-sm text-muted-foreground">
          <ReactMarkdown components={markdownComponents}>
          {discussion.content && discussion.content?.length > 100
            ? discussion.content.slice(0, 100) + "..."
            : discussion.content || ""}
          </ReactMarkdown>
        </p>
        {discussion.created_at && (
          <p className="text-xs text-muted-foreground mt-2">
            {new Date(discussion.created_at).toLocaleDateString()}
          </p>
        )}
      </CardHeader>
    </Card>
  );

  const markdownComponents = {
    p: ({ ...props }) => (
      <p className="dark:text-neutral-300 text-neutral-800 leading-relaxed mb-4" {...props} />
    ),
    strong: ({ ...props }) => (
      <strong className="font-bold dark:text-neutral-200 text-neutral-900" {...props} />
    ),
    em: ({ ...props }) => (
      <em className="italic dark:text-neutral-400 text-neutral-700" {...props} />
    ),
    h1: ({ ...props }) => (
      <h1 className="text-3xl font-bold mt-8 mb-4 dark:text-neutral-100 text-neutral-900 border-b border-neutral-300 dark:border-neutral-700 pb-2" {...props} />
    ),
    h2: ({ ...props }) => (
      <h2 className="text-2xl font-bold mt-6 mb-3 dark:text-neutral-100 text-neutral-900 border-b border-neutral-300 dark:border-neutral-700 pb-2" {...props} />
    ),
    h3: ({ ...props }) => (
      <h3 className="text-xl font-bold mt-5 mb-2 dark:text-neutral-100 text-neutral-900" {...props} />
    ),
    h4: ({ ...props }) => (
      <h4 className="text-lg font-semibold mt-4 mb-2 dark:text-neutral-200 text-neutral-800" {...props} />
    ),
    h5: ({ ...props }) => (
      <h5 className="text-base font-semibold mt-3 mb-2 dark:text-neutral-200 text-neutral-800" {...props} />
    ),
    h6: ({ ...props }) => (
        <h6 className="text-sm font-semibold mt-2 mb-1 dark:text-neutral-300 text-neutral-700" {...props} />
    ),
    a: ({ href, children, ...props }: any) => (
      <a
        href={href}
        className="text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 underline"
        target="_blank"
        rel="noopener noreferrer"
        {...props}
      >
        {children}
      </a>
    ),
    ul: ({ ...props }) => <ul className="list-disc ml-6 mb-4 space-y-1" {...props} />,
    ol: ({ ...props }) => <ol className="list-decimal ml-6 mb-4 space-y-1" {...props} />,
    li: ({ ...props }) => <li className="mb-1" {...props} />,
    blockquote: ({ ...props }) => (
      <div className="rounded-lg">
        <blockquote className="border-l-4 border-blue-500 dark:border-blue-400 bg-neutral-100 dark:bg-neutral-800 p-4 rounded-r-lg mt-4 mb-4 italic" {...props} />
      </div>
    ),
    code: ({ className, children, ...props }: any) => {
      const isInline = !className;
      return isInline ? (
        <code className="bg-neutral-200 dark:bg-neutral-800 rounded px-1.5 py-0.5 font-mono text-sm text-red-600 dark:text-red-400" {...props}>
          {children}
        </code>
      ) : (
        <code className={`${className || ''} block bg-transparent text-inherit p-0 font-mono text-sm`} {...props}>
          {children}
        </code>
      );
    },
    pre: ({ children, ...props }: any) => {
      return (
        <pre className="bg-neutral-900 dark:bg-neutral-950 text-neutral-100 p-4 rounded-lg mt-4 mb-4 overflow-x-auto border border-neutral-800" {...props}>
          {children}
        </pre>
      );
    },
    img: ({ src, alt, ...props }: any) => (
      // Images de contenu limitées pour ne pas prendre toute la page
      // eslint-disable-next-line @next/next/no-img-element
      <img 
        src={src || ""} 
        alt={alt || "Image"} 
        className="rounded-md max-h-96 w-auto max-w-full my-4 shadow-lg object-contain" 
        {...props} 
      />
    ),
    hr: ({ ...props }) => (
      <hr className="my-6 border-neutral-300 dark:border-neutral-700" {...props} />
    ),
    table: ({ ...props }) => (
      <div className="overflow-x-auto my-4">
        <table className="min-w-full border-collapse border border-neutral-300 dark:border-neutral-700" {...props} />
      </div>
    ),
    thead: ({ ...props }) => (
      <thead className="bg-neutral-100 dark:bg-neutral-800" {...props} />
    ),
    tbody: ({ ...props }) => (
      <tbody className="bg-white dark:bg-neutral-900" {...props} />
    ),
    tr: ({ ...props }) => (
      <tr className="border-b border-neutral-300 dark:border-neutral-700" {...props} />
    ),
    th: ({ ...props }) => (
      <th className="border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-left font-semibold dark:text-neutral-200 text-neutral-900" {...props} />
    ),
    td: ({ ...props }) => (
      <td className="border border-neutral-300 dark:border-neutral-700 px-4 py-2 dark:text-neutral-300 text-neutral-800" {...props} />
    ),
    input: ({ type, checked, ...props }: any) => {
      if (type === 'checkbox') {
        return (
          <input
            type="checkbox"
            checked={checked}
            disabled
            className="mr-2 accent-blue-500"
            {...props}
          />
        );
      }
      return <input type={type} {...props} />;
    },
    del: ({ ...props }) => (
        <del className="line-through text-neutral-500 dark:text-neutral-500" {...props} />
    ),
    ins: ({ ...props }) => (
      <ins className="underline decoration-green-500" {...props} />
    ),
  };

  const isAuthor =
    !!selectedDiscussion &&
    !!currentUserId &&
    selectedDiscussion.user_id === currentUserId;

  // Charger le profil de l'auteur du thread
  useEffect(() => {
    if (!selectedDiscussion?.user_id) {
      setAuthorProfile(null);
      return;
    }

    const controller = new AbortController();

    fetch(`/api/forum/user/${selectedDiscussion.user_id}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setAuthorProfile(data);
      })
      .catch(() => {
        // En cas d'erreur, conserver un profil nul, l'UI reste fonctionnelle
      });

    return () => controller.abort();
  }, [selectedDiscussion?.user_id]);

  // Charger les commentaires quand un thread est sélectionné
  useEffect(() => {
    if (!selectedDiscussion) {
      setComments([]);
      return;
    }

    const controller = new AbortController();
    setIsLoadingComments(true);

    fetch(`/api/forum/thread/${selectedDiscussion.id}/comments`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setComments(data.comments || []);
      })
      .catch(() => {
        // en cas d'erreur, on laisse la liste vide
      })
      .finally(() => {
        setIsLoadingComments(false);
      });

    return () => controller.abort();
  }, [selectedDiscussion?.id]);

  // Charger les profils des auteurs des commentaires (si présents)
  useEffect(() => {
    if (!selectedDiscussion || comments.length === 0) return;

    const rawComments: any[] = comments as any[];
    const ids = Array.from(
      new Set(
        rawComments
          .map((c) => c?.user_id as string | undefined)
          .filter((id): id is string => !!id && !commentProfiles[id])
      )
    );

    ids.forEach((id, index) => {
      if (fetchingCommentProfiles.current.has(id)) return;

      fetchingCommentProfiles.current.add(id);

      setTimeout(() => {
        fetch(`/api/forum/user/${id}`)
          .then((res) => {
            if (!res.ok) return null;
            return res.json();
          })
          .then((data) => {
            if (!data) return;
            setCommentProfiles((prev) => ({
              ...prev,
              [id]: data,
            }));
          })
          .catch(() => {
            // Ignorer les erreurs réseau ponctuelles
          })
          .finally(() => {
            fetchingCommentProfiles.current.delete(id);
          });
      }, index * 100);
    });
  }, [selectedDiscussion, comments, commentProfiles]);

  const renderUserHeader = (profile?: ForumUserProfile | null, compact?: boolean) => {
    if (!profile) return null;

    const initials = profile.username
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

    if (compact) {
      return (
        <div className="flex items-center gap-2 mb-2">
          <div className="h-6 w-6 rounded-full bg-muted overflow-hidden flex items-center justify-center text-[10px] font-semibold shrink-0">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatarUrl}
                alt={profile.username}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="text-xs font-medium truncate">{profile.username}</span>
            {profile.isAdmin && <Badge variant="destructive" className="text-[10px] px-1 py-0 h-4">Admin</Badge>}
            {profile.isPartner && <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">Partner</Badge>}
            {profile.isVip && <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">VIP</Badge>}
            {profile.isSemiVip && <Badge className="text-[10px] px-1 py-0 h-4">Semi-VIP</Badge>}
          </div>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-3 mb-4">
        <div className="h-10 w-10 rounded-full bg-muted overflow-hidden flex items-center justify-center text-xs font-semibold">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatarUrl}
              alt={profile.username}
              className="h-full w-full object-cover"
            />
          ) : (
            <span>{initials}</span>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">{profile.username}</span>
            {profile.isAdmin && <Badge variant="destructive">Admin</Badge>}
            {profile.isPartner && <Badge variant="outline">Partner</Badge>}
            {profile.isVip && <Badge variant="secondary">VIP</Badge>}
            {profile.isSemiVip && <Badge>Semi-VIP</Badge>}
          </div>
        </div>
      </div>
    );
  };

  // Étape 1 : liste des threads
  if (!selectedDiscussion) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>

        <div className="flex flex-col gap-4">
          {discussions.map(renderDiscussionCard)}
        </div>
      </div>
    );
  }

  // Étape 2 : vue d'un thread avec colonne user + contenu + commentaires
  return (
    <div>
      <div className="space-y-6">
        <div className="flex flex-col items-start gap-4">
          <button
            type="button"
            onClick={() => {
              playSound("click");
              setSelectedDiscussion(null);
            }}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs md:text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>{t("backToList") ?? "Retour à la liste"}</span>
          </button>

          <div className="flex items-center gap-3 w-full justify-between">
            <div className="h-10 w-10 rounded-full bg-muted overflow-hidden flex items-center justify-center text-xs font-semibold">
              {authorProfile?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={authorProfile.avatarUrl}
                  alt={authorProfile.username}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>
                  {authorProfile?.username
                    ?.split(" ")
                    .map((part) => part[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2) || "?"}
                </span>
              )}
            </div>
            <div className="flex-1 flex items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  {authorProfile?.username || (selectedDiscussion as any)?.user_id || "Anonyme"}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {authorProfile?.isAdmin && <Badge variant="destructive" className="text-white">Admin</Badge>}
                  {authorProfile?.isPartner && <Badge variant="outline">Partner</Badge>}
                  {authorProfile?.isVip && <Badge variant="secondary">VIP</Badge>}
                  {authorProfile?.isSemiVip && <Badge>Semi-VIP</Badge>}
                </div>
              </div>

              {isAuthor && (
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => {
                    playSound("click");
                    setIsEditing((prev) => !prev);
                    setEditContent(selectedDiscussion.content || "");
                  }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z"
                      fill="currentColor"
                    />
                    <path
                      d="M20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"
                      fill="currentColor"
                    />
                  </svg>
                  <span className="sr-only">{t("editThread") ?? "Modifier le post"}</span>
                </Button>
              )}
            </div>
          </div>
        </div>

        <Card>
          <CardContent>
            <h1 className="mb-4 text-2xl font-bold leading-tight">
              {selectedDiscussion.title}
            </h1>
            {isAuthor && isEditing ? (
              <div className="space-y-3">
                <Textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  rows={10}
                  placeholder={t("editPlaceholder") ?? "Modifie ton message..."}
                />
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isSaving}
                    onClick={() => {
                      setIsEditing(false);
                      setEditContent(selectedDiscussion.content || "");
                    }}
                  >
                    {t("cancelEdit") ?? "Annuler"}
                  </Button>
                  <Button
                    size="sm"
                    disabled={isSaving || !editContent.trim()}
                    onClick={async () => {
                      if (!selectedDiscussion) return;
                      try {
                        setIsSaving(true);
                        const res = await fetch(`/api/forum/thread/${selectedDiscussion.id}`, {
                          method: "PATCH",
                          headers: {
                            "Content-Type": "application/json",
                          },
                          body: JSON.stringify({ content: editContent.trim() }),
                        });

                        if (!res.ok) {
                          const data = await res.json().catch(() => ({}));
                          throw new Error(data.error || "Failed to update thread");
                        }

                        // Mettre à jour le contenu localement
                        setSelectedDiscussion({
                          ...selectedDiscussion,
                          content: editContent.trim(),
                        } as Discussion);
                        setIsEditing(false);
                        toast.success(t("editSuccess") ?? "Post mis à jour");
                      } catch (error) {
                        console.error(error);
                        toast.error(t("editError") ?? "Erreur lors de la mise à jour du post");
                      } finally {
                        setIsSaving(false);
                      }
                    }}
                  >
                    {isSaving ? t("saving") ?? "Enregistrement..." : t("saveEdit") ?? "Enregistrer"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="prose dark:prose-invert max-w-none">
                <ReactMarkdown components={markdownComponents}>
                  {selectedDiscussion.content
                    ?.replace(/\\r\\n/g, '\n')
                    .replace(/\\n/g, '\n')
                    .replace(/\\r/g, '\n')
                    .replace(/\r\n/g, '\n')
                    .replace(/\r/g, '\n') || ''}
                </ReactMarkdown>
              </div>
            )}
          </CardContent>
        </Card>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold">{t("commentsTitle")}</h2>

          {isLoadingComments ? (
            <p className="text-sm text-muted-foreground">
              {t("loadingComments") ?? "Chargement des commentaires..."}
            </p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noComments")}</p>
          ) : (
            <div className="space-y-4">
              {buildCommentTree(comments).map((node) => {
                const renderComment = (comment: CommentNode, depth: number) => {
                  const profile =
                    (comment.user_id && commentProfiles[comment.user_id]) || null;
                  const isReplying = replyingToCommentId === comment.id;

                  const isReply = depth > 0;

                  return (
                    <div
                      key={comment.id}
                      className={isReply ? "ml-5 md:ml-8 border-l-2 border-muted pl-5" : ""}
                    >
                      <Card className={isReply ? "py-1.5" : "py-2"}>
                        <CardContent className={isReply ? "pt-4 pb-2 px-5" : "pt-4"}>
                          {renderUserHeader(profile, isReply)}
                          <div className={isReply ? "prose prose-sm dark:prose-invert max-w-none text-sm" : "prose dark:prose-invert max-w-none"}>
                            <ReactMarkdown components={markdownComponents}>
                              {comment.content}
                            </ReactMarkdown>
                          </div>
                          {currentUserId && (
                            <div className={isReply ? "mt-3" : "mt-3"}>
                              <button
                                type="button"
                                className="text-xs text-muted-foreground hover:text-foreground"
                                onClick={() => {
                                  setReplyingToCommentId(comment.id);
                                  setReplyContent("");
                                }}
                              >
                                {t("reply") ?? "Répondre"}
                              </button>
                              {isReplying && (
                                <div className="mt-3 space-y-2">
                                  <Textarea
                                    value={replyContent}
                                    onChange={(e) => setReplyContent(e.target.value)}
                                    rows={isReply ? 2 : 3}
                                    placeholder={t("replyPlaceholder") ?? "Écris ta réponse..."}
                                    className="text-sm"
                                  />
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 text-xs"
                                      onClick={() => {
                                        setReplyingToCommentId(null);
                                        setReplyContent("");
                                      }}
                                    >
                                      {t("cancelReply") ?? "Annuler"}
                                    </Button>
                                    <Button
                                      size="sm"
                                      className="h-7 text-xs"
                                      disabled={isPostingComment || !replyContent.trim()}
                                      onClick={async () => {
                                        if (!selectedDiscussion) return;
                                        try {
                                          setIsPostingComment(true);
                                          const res = await fetch(
                                            `/api/forum/thread/${selectedDiscussion.id}/comments`,
                                            {
                                              method: "POST",
                                              headers: { "Content-Type": "application/json" },
                                              body: JSON.stringify({
                                                content: replyContent.trim(),
                                                parent_id: comment.id,
                                              }),
                                            }
                                          );
                                          if (!res.ok) {
                                            const data = await res.json().catch(() => ({}));
                                            throw new Error(data.error || "Failed to add reply");
                                          }
                                          const data = await res.json();
                                          if (data.comment) {
                                            setComments((prev) => [...prev, data.comment]);
                                          }
                                          setReplyingToCommentId(null);
                                          setReplyContent("");
                                          toast.success(t("replySuccess") ?? "Réponse ajoutée.");
                                        } catch (err) {
                                          console.error(err);
                                          toast.error(t("commentError") ?? "Erreur lors de l'ajout.");
                                        } finally {
                                          setIsPostingComment(false);
                                        }
                                      }}
                                    >
                                      {isPostingComment ? (t("postingComment") ?? "Publication...") : (t("postReply") ?? "Répondre")}
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                      {comment.children.length > 0 && (
                        <div className={isReply ? "mt-3 space-y-3" : "mt-3 space-y-3"}>
                          {comment.children.map((child) => renderComment(child, depth + 1))}
                        </div>
                      )}
                    </div>
                  );
                };
                return renderComment(node, 0);
              })}
            </div>
          )}

          {currentUserId ? (
            <div className="mt-4 space-y-3">
              <Textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                rows={4}
                placeholder={t("addCommentPlaceholder") ?? "Ajoute un commentaire..."}
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={isPostingComment || !newComment.trim()}
                  onClick={async () => {
                    if (!selectedDiscussion) return;
                    try {
                      setIsPostingComment(true);
                      const res = await fetch(
                        `/api/forum/thread/${selectedDiscussion.id}/comments`,
                        {
                          method: "POST",
                          headers: {
                            "Content-Type": "application/json",
                          },
                          body: JSON.stringify({
                            content: newComment.trim(),
                          }),
                        }
                      );

                      if (!res.ok) {
                        const data = await res.json().catch(() => ({}));
                        const errMsg = data.error || "Failed to add comment";
                        const errDetails = data.details ? ` (${data.details})` : "";
                        throw new Error(errMsg + errDetails);
                      }

                      const data = await res.json();
                      if (data.comment) {
                        setComments((prev) => [...prev, data.comment]);
                      }
                      setNewComment("");
                      toast.success(
                        t("commentSuccess") ?? "Commentaire ajouté avec succès."
                      );
                    } catch (error) {
                      console.error(error);
                      const message = error instanceof Error ? error.message : (t("commentError") ?? "Erreur lors de l'ajout du commentaire.");
                      toast.error(message);
                    } finally {
                      setIsPostingComment(false);
                    }
                  }}
                >
                  {isPostingComment
                    ? t("postingComment") ?? "Publication..."
                    : t("postComment") ?? "Publier le commentaire"}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              {t("mustBeLoggedInToComment") ??
                "Tu dois être connecté pour ajouter un commentaire."}
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
