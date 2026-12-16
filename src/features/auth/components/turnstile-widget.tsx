"use client";

import Script from "next/script";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

type TurnstileApi = {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  remove(widgetId: string): void;
  reset(widgetId: string): void;
};

type TurnstileWindow = Window & { turnstile?: TurnstileApi };

export type TurnstileWidgetHandle = {
  reset(): void;
};

type TurnstileWidgetProps = {
  siteKey: string;
  onToken(token: string): void;
  onExpired(): void;
  onError(): void;
  ariaLabel?: string;
};

function getTurnstileApi() {
  return (window as TurnstileWindow).turnstile;
}

export const TurnstileWidget = forwardRef<TurnstileWidgetHandle, TurnstileWidgetProps>(
  function TurnstileWidget({ siteKey, onToken, onExpired, onError, ariaLabel = "Verificação de segurança da demonstração" }, forwardedRef) {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | null>(null);
    const [scriptReady, setScriptReady] = useState(false);

    const renderWidget = useCallback(() => {
      const api = getTurnstileApi();
      if (!api || !containerRef.current || widgetIdRef.current) return;

      widgetIdRef.current = api.render(containerRef.current, {
        sitekey: siteKey,
        callback: onToken,
        "expired-callback": onExpired,
        "error-callback": onError,
        appearance: "interaction-only",
        retry: "auto",
        size: "flexible",
        theme: "auto",
      });
    }, [onError, onExpired, onToken, siteKey]);

    useEffect(() => {
      if (scriptReady) renderWidget();
    }, [renderWidget, scriptReady]);

    useEffect(() => () => {
      const api = getTurnstileApi();
      if (api && widgetIdRef.current) api.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    }, []);

    useImperativeHandle(forwardedRef, () => ({
      reset() {
        const api = getTurnstileApi();
        if (api && widgetIdRef.current) api.reset(widgetIdRef.current);
      },
    }), []);

    return (
      <>
        <Script
          id="cloudflare-turnstile"
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onLoad={() => setScriptReady(true)}
          onReady={() => setScriptReady(true)}
          onError={onError}
        />
        <div
          ref={containerRef}
          className="min-h-[65px] w-full overflow-hidden"
          aria-label={ariaLabel}
        />
      </>
    );
  },
);
