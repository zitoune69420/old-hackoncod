"use client";

import React, { useState } from "react";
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

interface ReviewsFormProps {
  session: any;
}

export default function ReviewsForm({ session }: ReviewsFormProps) {
  const t = useTranslations("reviews");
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
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_name: session?.user?.name || "",
          message,
          note,
          date_created: new Date(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to submit review');
      }

      setShowReview(false);
      setMessage("");
      setNote(0);
      toast.success(t("toasts.reviewAdded"));
      window.location.reload();
    } catch (error) {
      toast.error(t("toasts.errorAdding"));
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
              disabled={!message.trim() || note === 0}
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
