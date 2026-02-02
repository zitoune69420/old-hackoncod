"use client";

import { useRef, useEffect, useCallback } from "react";

export type SoundType = "success" | "error" | "warning" | "click";

export function useSound() {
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
    audios.forEach((a) => {
      if (a) a.volume = 0.7;
    });
    return () => audios.forEach((a) => {
      if (a) a.pause();
    });
  }, []);

  const playSound = useCallback((type: SoundType) => {
    const audio =
      type === "success"
        ? successSoundRef.current
        : type === "error"
          ? errorSoundRef.current
          : type === "warning"
            ? warningSoundRef.current
            : clickSoundRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {}
  }, []);

  return playSound;
}
