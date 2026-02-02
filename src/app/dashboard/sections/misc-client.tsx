"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
  SelectItem,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { injectors, tools } from '@/data/pages/misc';
import { useTranslations } from "@/hooks/use-translations";
import { toast } from "sonner";

export const MiscClient: React.FC = () => {
  const t = useTranslations("misc");
  const [selectedType, setSelectedType] = useState("injectors");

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

  const handleTypeChange = (value: string) => {
    playSound("click");
    setSelectedType(value);
  };

  const handleDownload = async (link: string, title: string) => {
    const getFileIdFromLink = (linkValue: string): string | null => {
      try {
        const parsed = new URL(linkValue);
        const segments = parsed.pathname.split('/').filter(Boolean);
        return segments[segments.length - 1] || null;
      } catch {
        if (linkValue.includes('/')) {
          const segments = linkValue.split('/').filter(Boolean);
          return segments[segments.length - 1] || null;
        }
        return linkValue || null;
      }
    };

    let finalUrl = link;
    
    // Si c'est déjà une URL Supabase, on l'utilise directement
    if (link.startsWith('http://') || link.startsWith('https://')) {
      if (link.includes('supabase.co') || link.includes('supabase')) {
        window.open(finalUrl, "_blank", "noopener,noreferrer");
        toast.success(t("toasts.downloadStarted"));
        playSound("success");
        return;
      }
      
      // Si c'est une URL avec /uploads/, on essaie de la résoudre via Supabase
      if (link.includes('/uploads/')) {
        const fileId = getFileIdFromLink(link);
        if (fileId) {
          try {
            const response = await fetch(`/api/files/download?id=${encodeURIComponent(fileId)}`);
            if (response.ok) {
              const data = await response.json();
              if (data.url) {
                finalUrl = data.url;
                window.open(finalUrl, "_blank", "noopener,noreferrer");
                toast.success(t("toasts.downloadStarted"));
                playSound("success");
                return;
              }
            }
          } catch (error) {
          }
        }
      }
      
      // Sinon URL externe normale
      window.open(finalUrl, "_blank", "noopener,noreferrer");
      toast.success(t("toasts.downloadStarted"));
      playSound("success");
      return;
    }

    const fileId = getFileIdFromLink(link);

    if (fileId) {
      try {
        const response = await fetch(`/api/files/download?id=${encodeURIComponent(fileId)}`);
        if (response.ok) {
          const data = await response.json();
          if (data.url) {
            finalUrl = data.url;
          }
        }
      } catch {
        finalUrl = link;
      }
    }

    window.open(finalUrl, "_blank", "noopener,noreferrer");
    toast.success(t("toasts.downloadStarted"));
    playSound("success");
  };

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-col">
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("description")}
        </p>

        <Select value={selectedType} onValueChange={handleTypeChange}>
          <SelectTrigger className="w-[300px] mt-2 rounded-lg">
            <SelectValue placeholder={t("selectTypePlaceholder")} />
          </SelectTrigger>
          <SelectContent className="rounded-lg">
            <SelectItem value="injectors">{t("injectors")}</SelectItem>
            <SelectItem value="tools">{t("tools")}</SelectItem>
          </SelectContent>
        </Select>

        <div className="mt-6 space-y-4 grid grid-cols-3 w-[67%] gap-4">
          {/* Injectors */}
          <div className={`contents ${selectedType === "injectors" ? "" : "hidden"}`}>
            {injectors.map((item, index) => (
              <Card key={`injector-${index}`} className="flex flex-col mb-4 rounded-xl hover:bg-accent transition-colors hover:cursor-pointer" onClick={() => {
                playSound("click");
                handleDownload(item.link, item.title);
              }}>
                <CardContent className="grow">
                  <h2 className="text-lg font-medium">{item.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    {t("clickToDownload")}{" "}
                    <a
                      className="text-primary cursor-pointer"
                      onClick={(e) => {
                        e.preventDefault();
                        playSound("click");
                        handleDownload(item.link, item.title);
                      }}
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t("download")}
                    </a>
                    .
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Tools */}
          <div className={`contents ${selectedType === "tools" ? "" : "hidden"}`}>
            {tools.map((item, index) => (
              <Card key={`tool-${index}`} className="flex flex-col mb-4 rounded-xl">
                <CardContent className="grow">
                  <h2 className="text-lg font-medium">{item.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    {t("clickToDownload")}{" "}
                    <a
                      className="underline text-primary cursor-pointer"
                      onClick={(e) => {
                        e.preventDefault();
                        playSound("click");
                        handleDownload(item.link, item.title);
                      }}
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t("download")}
                    </a>
                    .
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
