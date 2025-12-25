"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StarIcon } from "@heroicons/react/24/outline";
import { useTranslations } from "@/hooks/use-translations";
import { useCsrfToken } from "@/hooks/use-csrf";

interface ReviewsFormProps {
  session: any;
}

export default function ReviewsForm({ session }: ReviewsFormProps) {
  const t = useTranslations("reviews");
  const router = useRouter();
  const { token: csrfToken, loading: csrfLoading } = useCsrfToken();
  const [showReview, setShowReview] = useState(false);
  const [message, setMessage] = useState("");
  const [note, setNote] = useState(0);
  const isAuthenticated = !!session?.user;

  const handleAddReview = () => {
    if (isAuthenticated) {
      setShowReview(true);
    } else {
      toast.error(t("toasts.mustBeLoggedIn"));
    }
  };

  const handleSubmitReview = async () => {
    if (!csrfToken) {
      toast.error('CSRF token not available. Please refresh the page.');
      return;
    }

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          message,
          note,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error || 'Failed to submit review';
        console.error('Review submission error:', errorMessage, errorData);
        throw new Error(errorMessage);
      }

      const responseData = await response.json();
      const roleAdded = responseData.roleAdded || false;

      setShowReview(false);
      setMessage("");
      setNote(0);
      toast.success(t("toasts.reviewAdded"));
      
      // Afficher un toast pour actualiser la page si un rôle a été ajouté
      if (roleAdded) {
        setTimeout(() => {
          toast.info(t("toasts.refreshPage"), {
            duration: 5000,
          });
        }, 1000);
      }
      
      // Utiliser router.refresh() pour revalider les données serveur (sidebar, etc.)
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("toasts.errorAdding"));
    }
  };

  return (
    <>
      <Dialog open={showReview} onOpenChange={setShowReview}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{t("form.title")}</DialogTitle>
            <DialogDescription>
              {t("form.description")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="message">{t("form.messageLabel")}</Label>
              <Textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t("form.messagePlaceholder")}
              />
            </div>
            <div className="grid gap-2">
              <Label>{t("form.noteLabel")}</Label>
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setNote(index + 1)}
                    className="focus:outline-none hover:scale-110 transition-transform"
                  >
                    <StarIcon
                      className={`size-6 ${index < note
                          ? "text-primary fill-primary"
                          : "text-muted-foreground"
                        }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setShowReview(false)}>
              {t("form.cancel")}
            </Button>
            <Button
              onClick={handleSubmitReview}
              disabled={!message.trim() || note === 0 || csrfLoading || !csrfToken}
            >
              {t("form.publish")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Button className="cursor-pointer" onClick={handleAddReview}>
        {t("addReview")}
      </Button>
    </>
  );
};
