"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  MessageCircle,
  X,
  Send,
  Bot,
  Loader2,
  AudioLines,
  Plus,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import Image from "next/image";
import ReactMarkdown from "react-markdown";

interface Message {
  id: string;
  content: string;
  role: "user" | "assistant";
  timestamp: Date;
}

interface ChatbotProps {
  userImage?: string | null;
  userName?: string | null;
}

export function Chatbot({ userImage, userName }: ChatbotProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [isTyping, setIsTyping] = React.useState(false);
  const [messages, setMessages] = React.useState<Message[]>([
    {
      id: "1",
      content: "Bonjour ! Comment puis-je vous aider aujourd'hui ?",
      role: "assistant",
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = React.useState("");
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  React.useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isTyping) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      content: inputValue,
      role: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, newMessage]);
    const userInput = inputValue;
    setInputValue("");
    setIsTyping(true);

    // Créer un message bot temporaire pour le streaming
    const botMessageId = (Date.now() + 1).toString();
    const botMessage: Message = {
      id: botMessageId,
      content: "",
      role: "assistant",
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, botMessage]);

    try {
      // Préparer les messages pour l'API (sans le message bot vide)
      const messagesForAPI = [
        ...messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
        {
          role: "user" as const,
          content: userInput,
        },
      ];

      const response = await fetch("/api/chatbot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: messagesForAPI }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response from chatbot");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulatedContent = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6);
              if (data === "[DONE]") {
                setIsTyping(false);
                break;
              }

              try {
                const parsed = JSON.parse(data);
                if (parsed.content) {
                  accumulatedContent += parsed.content;
                  // Mettre à jour le message bot en temps réel
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === botMessageId
                        ? { ...msg, content: accumulatedContent }
                        : msg
                    )
                  );
                  scrollToBottom();
                }
              } catch (e) {
                // Ignorer les erreurs de parsing
              }
            }
          }
        }
      }

      setIsTyping(false);
    } catch (error) {
      console.error("Error sending message:", error);
      // En cas d'erreur, mettre à jour le message avec un message d'erreur
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === botMessageId
            ? {
                ...msg,
                content:
                  "Désolé, une erreur s'est produite. Veuillez réessayer.",
              }
            : msg
        )
      );
      setIsTyping(false);
    }
  };

  return (
    <>
      {/* Bulle flottante */}
      <div
        className={cn(
          "fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6",
          isOpen && "hidden"
        )}
      >
        <Button
          onClick={() => setIsOpen(true)}
          size="icon"
          variant="outline"
          className={cn(
            "relative h-10 w-10 rounded-full shadow-lg transition-all duration-300",
            "bg-primary text-primary-foreground",
            !isOpen && "animate-in fade-in slide-in-from-bottom-4 zoom-in-95 bounce-in",
            "hover:scale-110 hover:shadow-xl active:scale-95"
          )}
          aria-label="Ouvrir le chatbot"
        >
          <MessageCircle className="relative z-10 h-6 w-6" />
        </Button>
      </div>

      {/* Panneau de chat */}
      <div
        className={cn(
          "fixed bottom-4 right-4 z-50 flex h-[calc(100vh-2rem)] w-[calc(100vw-2rem)] max-h-[600px] max-w-[400px] flex-col overflow-hidden rounded-xl border bg-card shadow-2xl backdrop-blur-sm transition-all duration-500 ease-out",
          "sm:bottom-6 sm:right-6 sm:h-[600px] sm:w-[400px]",
          isOpen
            ? "opacity-100 translate-y-0 scale-100 animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-4"
            : "pointer-events-none opacity-0 translate-y-8 scale-90 animate-out fade-out-0 zoom-out-90 slide-out-to-bottom-8"
        )}
      >
        {/* Header */}
        <CardHeader className="flex flex-row items-center justify-between border-b bg-gradient-to-r from-muted/50 to-muted/30 pt-6 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 ring-2 ring-primary/20">
              <AvatarFallback className="bg-primary text-primary-foreground">
                <Bot className="h-5 w-5" />
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-base">Assistant</CardTitle>
              <div className="flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500"></span>
                </span>
                <p className="text-xs text-muted-foreground">En ligne</p>
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsOpen(false)}
            className="h-8 w-8 transition-colors hover:bg-destructive/10 hover:text-destructive"
            aria-label="Fermer le chatbot"
          >
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        {/* Messages */}
        <CardContent className="flex-1 overflow-y-auto p-4 scrollbar-none">
          <div className="flex flex-col gap-4">
            {messages.map((message, index) => (
              <div
                key={message.id}
                className={cn(
                  "flex gap-3 animate-in fade-in slide-in-from-bottom-2",
                  message.role === "user" ? "flex-row-reverse" : "flex-row"
                )}
                style={{
                  animationDelay: `${index * 50}ms`,
                }}
              >
                {/* Avatar - toujours présent, même taille */}
                <Avatar className="h-8 w-8 shrink-0 ring-2 ring-primary/10">
                  {message.role === "assistant" ? (
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      <Bot className="h-4 w-4" />
                    </AvatarFallback>
                  ) : (
                    <>
                      {userImage ? (
                        <AvatarImage src={userImage} alt={userName || "User"} />
                      ) : null}
                      <AvatarFallback className="bg-secondary text-secondary-foreground text-xs">
                        {userName ? userName.charAt(0).toUpperCase() : "Vous"}
                      </AvatarFallback>
                    </>
                  )}
                </Avatar>
                {/* Message - aligné symétriquement */}
                <div
                  className={cn(
                    "rounded-lg px-4 py-2.5 shadow-sm transition-all hover:shadow-md",
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground",
                    // Largeur max pour éviter le chevauchement avec l'avatar de l'autre côté
                    // 2rem (avatar) + 0.75rem (gap) + 2rem (avatar opposé) + 0.75rem (gap opposé) = 5.5rem
                    "max-w-[calc(100%-5.5rem)]"
                  )}
                >
                  {message.role === "assistant" ? (
                    <div className="text-sm leading-relaxed prose prose-sm dark:prose-invert max-w-none">
                      <ReactMarkdown
                        components={{
                          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                          ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>,
                          li: ({ children }) => <li className="ml-2">{children}</li>,
                          code: ({ children, className }) => {
                            const isInline = !className;
                            return isInline ? (
                              <code className="bg-muted/50 px-1 py-0.5 rounded text-xs font-mono">{children}</code>
                            ) : (
                              <code className={className}>{children}</code>
                            );
                          },
                          pre: ({ children }) => (
                            <pre className="bg-muted/50 p-2 rounded text-xs overflow-x-auto mb-2">
                              {children}
                            </pre>
                          ),
                          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                          em: ({ children }) => <em className="italic">{children}</em>,
                          a: ({ href, children }) => (
                            <a href={href} className="text-primary underline hover:text-primary/80" target="_blank" rel="noopener noreferrer">
                              {children}
                            </a>
                          ),
                          h1: ({ children }) => <h1 className="text-lg font-bold mb-2 mt-2 first:mt-0">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-base font-bold mb-2 mt-2 first:mt-0">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-sm font-bold mb-1 mt-1 first:mt-0">{children}</h3>,
                          blockquote: ({ children }) => (
                            <blockquote className="border-l-4 border-primary/30 pl-3 italic my-2">
                              {children}
                            </blockquote>
                          ),
                        }}
                      >
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed">{message.content}</p>
                  )}
                  <p className="mt-1.5 text-xs opacity-70">
                    {message.timestamp.toLocaleTimeString("fr-FR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex gap-3 flex-row animate-in fade-in slide-in-from-bottom-2">
                <Avatar className="h-8 w-8 shrink-0 ring-2 ring-primary/10">
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    <Bot className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-muted text-foreground max-w-[calc(100%-5.5rem)] rounded-lg px-4 py-2.5 shadow-sm">
                  <div className="flex gap-1">
                    <span className="h-2 w-2 bg-current rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="h-2 w-2 bg-current rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="h-2 w-2 bg-current rounded-full animate-bounce"></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </CardContent>

        {/* Input */}
        <div className="border-t bg-gradient-to-r from-muted/30 to-muted/20 p-4 backdrop-blur-sm">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <Tooltip delayDuration={100}>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  variant="outline"
                  disabled={!isOpen || isTyping}
                  className="shrink-0 transition-all rounded-full"
                  type="button"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="z-[60]">
                <p>Reserved to Administrators</p>
              </TooltipContent>
            </Tooltip>
            <Input
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Tapez votre message..."
              className="flex-1 transition-all focus:ring-2 focus:ring-primary/20 rounded-full"
              disabled={!isOpen || isTyping}
            />
            {inputValue.trim() && (
              <Button
                type="submit"
                size="icon"
                disabled={!isOpen || isTyping}
                className="shrink-0 transition-all duration-300 bounce-in rounded-full"
              >
                {isTyping ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            )}
          </form>
        </div>
      </div>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm animate-in fade-in-0 duration-300"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
}
