"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HeartPulse } from "lucide-react";
import clsx from "clsx";
import { MessageBubble, TypingIndicator } from "./MessageBubble";
import { QuickActions } from "./QuickActions";
import { resolveNearbyPrestataires } from "@/lib/geolocationClient";
import { GEO_DENIED_MESSAGE } from "@/lib/prestataires";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChatWindowProps {
  messages: Message[];
  isLoading: boolean;
  onQuickAction: (text: string) => void;
  onLocalExchange: (userContent: string, assistantContent: string) => void;
}

function WelcomeScreen() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 pb-4 text-center">
      <div className="opacity-0 animate-fade-slide-up-delay-1 flex flex-col items-center">
        <div
          className="flex h-16 w-16 items-center justify-center rounded-full bg-arecie-greenLight"
          aria-hidden="true"
        >
          <HeartPulse size={28} className="text-arecie-green" strokeWidth={1.75} />
        </div>
        <h2 className="mt-4 text-2xl font-semibold text-gray-900">Bonjour 👋</h2>
        <p className="mt-2 max-w-xs text-base text-gray-600">
          Je suis l&apos;Assistant ARECIE. Comment puis-je vous aider ?
        </p>
      </div>
    </div>
  );
}

function RenewalBanner() {
  return (
    <div className="shrink-0 border-b border-arecie-green/10 bg-white px-3 py-2 sm:px-4">
      <a
        href="/renouvellement"
        aria-label="Déposer ou suivre mon dossier de renouvellement ASMAR 2027, avant le 31 décembre 2026"
        className="rnv-banner group relative mx-auto flex w-full max-w-3xl items-center gap-2.5 overflow-hidden rounded-2xl px-3 sm:gap-3 sm:px-4 py-2.5 text-white transition-transform duration-200 hover:scale-[1.01] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arecie-green"
      >
        <span className="rnv-banner-shine" aria-hidden="true" />
        <span className="relative text-2xl leading-none" aria-hidden="true">
          🗂️
        </span>
        <span className="relative flex min-w-0 flex-1 flex-col text-left">
          <span className="flex items-center gap-2 text-sm font-bold sm:text-base">
            <span className="rnv-banner-badge rounded-full bg-arecie-yellow px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-arecie-charcoal">
              Nouveau
            </span>
            <span className="truncate">
              <span className="sm:hidden">ASMAR 2027</span>
              <span className="hidden sm:inline">Renouvellement ASMAR 2027</span>
            </span>
          </span>
          <span className="truncate text-xs text-white/90 sm:text-sm">
            <span className="sm:hidden">Votre dossier avant le 31/12/2026</span>
            <span className="hidden sm:inline">
              Déposez ou suivez votre dossier en ligne · avant le 31 décembre 2026
            </span>
          </span>
        </span>
        <span className="relative shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-arecie-greenDark shadow-sm transition-transform group-hover:translate-x-0.5 sm:text-sm">
          J&apos;y vais →
        </span>
      </a>
    </div>
  );
}

export function ChatWindow({
  messages,
  isLoading,
  onQuickAction,
  onLocalExchange,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [geoLoading, setGeoLoading] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, geoLoading]);

  const handleNearbyProviders = useCallback(async () => {
    if (geoLoading || isLoading) return;

    const userLabel = "📍 Prestataires près de moi";

    if (!navigator.geolocation) {
      onLocalExchange(userLabel, GEO_DENIED_MESSAGE);
      return;
    }

    setGeoLoading(true);
    try {
      const { assistantContent } = await resolveNearbyPrestataires(userLabel);
      onLocalExchange(userLabel, assistantContent);
    } finally {
      setGeoLoading(false);
    }
  }, [geoLoading, isLoading, onLocalExchange]);

  const showEmptyState = messages.length === 0;
  const busy = isLoading || geoLoading;

  return (
    <div className="flex flex-1 flex-col min-h-0">
      <RenewalBanner />
      <div
        className="flex flex-1 flex-col gap-3 overflow-y-auto scroll-smooth bg-arecie-gray50 p-4"
        role="log"
        aria-live="polite"
      >
        {showEmptyState ? (
          <WelcomeScreen />
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
            {messages.map((msg, index) => (
              <MessageBubble key={index} role={msg.role} content={msg.content} />
            ))}
            {(isLoading || geoLoading) && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {showEmptyState && (
        <>
          <QuickActions onSelectAction={onQuickAction} disabled={busy} />
          <div className="shrink-0 border-t border-gray-100 bg-white px-4 pb-2">
            <button
              type="button"
              onClick={handleNearbyProviders}
              disabled={busy}
              aria-label="Trouver les prestataires agréés MU2S près de ma position"
              className={clsx(
                "flex w-full items-center justify-center gap-2 rounded-full border border-arecie-green/20 bg-arecie-greenLight px-4 py-2.5 text-sm font-medium text-arecie-green transition-all duration-200",
                "hover:border-arecie-green hover:bg-arecie-green hover:text-white",
                "active:scale-95",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arecie-green",
                busy && "cursor-not-allowed opacity-50 active:scale-100"
              )}
            >
              📍 Prestataires près de moi
            </button>
          </div>
        </>
      )}
    </div>
  );
}
