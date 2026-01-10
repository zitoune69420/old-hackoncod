"use client";

import { Order, TicketMessage } from "@/types/shop";
import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface TicketChatClientProps {
  order: Order;
  initialMessages: TicketMessage[];
  userId: string;
}

const statusLabels: Record<string, string> = {
  paid: 'Payé',
  in_progress: 'En cours',
  waiting_client: 'En attente client',
  completed: 'Terminé',
};

export function TicketChatClient({ order, initialMessages, userId }: TicketChatClientProps) {
  const [messages, setMessages] = useState<TicketMessage[]>(initialMessages);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newMessage.trim()) return;

    setIsSending(true);
    const messageContent = newMessage;
    setNewMessage('');

    try {
      const response = await fetch(`/api/shop/tickets/${order.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: messageContent,
          type: 'client',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors de l\'envoi du message');
      }

      // Ajouter le nouveau message à la liste
      setMessages([...messages, data.message]);
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de l\'envoi du message');
      setNewMessage(messageContent); // Restaurer le message en cas d'erreur
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Ticket #{order.id.slice(0, 8)}
            </h1>
            <p className="text-muted-foreground">
              {order.product?.name || 'Produit'}
            </p>
          </div>
          <Badge variant="default">
            {statusLabels[order.status] || order.status}
          </Badge>
        </div>
      </div>

      <Card className="h-[600px] flex flex-col">
        <CardHeader>
          <CardTitle>Chat</CardTitle>
          <CardDescription>
            Communiquez avec notre équipe pour finaliser votre commande
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col space-y-4">
          <div className="flex-1 overflow-y-auto pr-4">
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.type === 'client' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.type === 'system'
                        ? 'bg-muted text-muted-foreground'
                        : message.type === 'client'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-secondary-foreground'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    <p className="text-xs mt-1 opacity-70">
                      {new Date(message.created_at).toLocaleString('fr-FR')}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </div>
          
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <Textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Tapez votre message..."
              rows={2}
              className="flex-1"
            />
            <Button type="submit" disabled={isSending || !newMessage.trim()}>
              Envoyer
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

