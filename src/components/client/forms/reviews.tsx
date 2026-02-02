"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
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
import { Input } from "@/components/ui/input";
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
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const isAuthenticated = !!session?.user;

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

  const handleAddReview = () => {
    playSound("click");
    if (isAuthenticated) {
      setShowReview(true);
    } else {
      toast.error(t("toasts.mustBeLoggedIn"));
      playSound("error");
    }
  };

  const handleSubmitReview = async () => {
    playSound("click");
    if (!csrfToken) {
      toast.error('CSRF token not available. Please refresh the page.');
      playSound("error");
      return;
    }

    try {
      setUploadingImage(true);
      
      // Upload de l'image si un fichier est sélectionné
      let imagePath: string | null = null;
      if (imageFile) {
        const formData = new FormData();
        formData.append('file', imageFile);
        
        const uploadResponse = await fetch('/api/reviews/image', {
          method: 'POST',
          body: formData
        });
        
        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json().catch(() => ({ error: 'Failed to upload image' }));
          throw new Error(errorData.error || t("toasts.errorUploadingImage"));
        }
        
        const uploadData = await uploadResponse.json();
        imagePath = uploadData.imagePath;
      }
      
      setUploadingImage(false);

      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          message,
          note,
          image: imagePath,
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
      setImageFile(null);
      setImagePreview(null);
      toast.success(t("toasts.reviewAdded"));
      playSound("success");
      
      // Afficher un toast pour actualiser la page si un rôle a été ajouté
      if (roleAdded) {
        setTimeout(() => {
          toast.info(t("toasts.refreshPage"), {
            duration: 5000,
          });
          playSound("warning");
        }, 1000);
      }
      
      // Utiliser router.refresh() pour revalider les données serveur (sidebar, etc.)
      router.refresh();
    } catch (error) {
      setUploadingImage(false);
      toast.error(error instanceof Error ? error.message : t("toasts.errorAdding"));
      playSound("error");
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
                    type="button"
                    onClick={() => {
                      playSound("click");
                      setNote(index + 1);
                    }}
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
            <div className="grid gap-2">
              <Label htmlFor="image">{t("form.imageLabel")}</Label>
              <Input
                id="image"
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    playSound("click");
                    setImageFile(file);
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      setImagePreview(reader.result as string);
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="cursor-pointer"
              />
              {imagePreview && (
                <div className="mt-2">
                  <img src={imagePreview} alt={t("form.imagePreview")} className="w-full max-w-xs h-auto object-cover rounded-md border" />
                </div>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                playSound("click");
                setShowReview(false);
                setImageFile(null);
                setImagePreview(null);
              }}
            >
              {t("form.cancel")}
            </Button>
            <Button
              onClick={handleSubmitReview}
              disabled={!message.trim() || note === 0 || csrfLoading || !csrfToken || uploadingImage}
            >
              {uploadingImage ? t("form.uploading") : t("form.publish")}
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
