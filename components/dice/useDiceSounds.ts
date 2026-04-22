"use client";

import { useEffect, useRef, useCallback } from "react";

const YAY_SRC = "/sounds/yay.mp3";
const AAW_SRC = "/sounds/aawwwww.mp3";

export function useDiceSounds() {
  const yayRef = useRef<HTMLAudioElement | null>(null);
  const aawRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const yay = new Audio(YAY_SRC);
    yay.preload = "auto";
    yay.load();
    yayRef.current = yay;

    const aaw = new Audio(AAW_SRC);
    aaw.preload = "auto";
    aaw.load();
    aawRef.current = aaw;

    return () => {
      yayRef.current = null;
      aawRef.current = null;
    };
  }, []);

  const play = useCallback((el: HTMLAudioElement | null) => {
    if (!el) return;
    el.currentTime = 0;
    el.play().catch(() => {
      // Autoplay policies may block playback for viewers who haven't
      // interacted with the page yet. Silently ignore.
    });
  }, []);

  const playYay = useCallback(() => play(yayRef.current), [play]);
  const playAaw = useCallback(() => play(aawRef.current), [play]);

  return { playYay, playAaw };
}
