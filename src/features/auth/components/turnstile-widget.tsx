"use client";

import Script from "next/script";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  createTurnstileWidgetController,
  type TurnstileApi,
  type TurnstileWidgetController,
} from "@/features/auth/turnstile-lifecycle";

type TurnstileWindow = Window & { turnstile?: TurnstileApi };

export type TurnstileWidgetHandle = {
  reset(): boolean;
};

type TurnstileWidgetProps = {
  siteKey: string;
  onToken(token: string): void;
  onExpired(): void;
  onTimeout(): void;
  onError(): void;
  ariaLabel?: string;
  showVerificationStatus?: boolean;
};

const TURNSTILE_READY_EVENT = "rode:turnstile-ready";
const TURNSTILE_SCRIPT_ERROR_EVENT = "rode:turnstile-script-error";

function getTurnstileApi() {
  return (window as TurnstileWindow).turnstile;
}

export const TurnstileWidget = forwardRef<TurnstileWidgetHandle, TurnstileWidgetProps>(
  function TurnstileWidget({ siteKey, onToken, onExpired, onTimeout, onError, ariaLabel = "Verificação de segurança da demonstração", showVerificationStatus = true }, forwardedRef) {
    const containerRef = useRef<HTMLDivElement>(null);
    const controllerRef = useRef<TurnstileWidgetController | null>(null);
    const callbacksRef = useRef({ onToken, onExpired, onTimeout, onError });
    const [verified, setVerified] = useState(false);
    callbacksRef.current = { onToken, onExpired, onTimeout, onError };

    const handleToken = useCallback((token: string) => {
      const normalizedToken = token.trim();
      if (!normalizedToken) {
        setVerified(false);
        callbacksRef.current.onError();
        return;
      }
      setVerified(true);
      callbacksRef.current.onToken(normalizedToken);
    }, []);

    const handleExpired = useCallback(() => {
      setVerified(false);
      callbacksRef.current.onExpired();
    }, []);

    const handleTimeout = useCallback(() => {
      setVerified(false);
      callbacksRef.current.onTimeout();
    }, []);

    const handleError = useCallback(() => {
      setVerified(false);
      callbacksRef.current.onError();
    }, []);

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const controller = createTurnstileWidgetController(container, siteKey, {
        onToken: handleToken,
        onExpired: handleExpired,
        onTimeout: handleTimeout,
        onError: handleError,
      });
      controllerRef.current = controller;

      const renderWidget = () => controller.render(getTurnstileApi());
      window.addEventListener(TURNSTILE_READY_EVENT, renderWidget);
      window.addEventListener(TURNSTILE_SCRIPT_ERROR_EVENT, handleError);
      renderWidget();

      return () => {
        window.removeEventListener(TURNSTILE_READY_EVENT, renderWidget);
        window.removeEventListener(TURNSTILE_SCRIPT_ERROR_EVENT, handleError);
        controller.remove(getTurnstileApi());
        if (controllerRef.current === controller) controllerRef.current = null;
      };
    }, [handleError, handleExpired, handleTimeout, handleToken, siteKey]);

    useImperativeHandle(forwardedRef, () => ({
      reset() {
        setVerified(false);
        return controllerRef.current?.reset(getTurnstileApi()) ?? false;
      },
    }), []);

    function announceScriptReady() {
      window.dispatchEvent(new Event(TURNSTILE_READY_EVENT));
    }

    function announceScriptError() {
      window.dispatchEvent(new Event(TURNSTILE_SCRIPT_ERROR_EVENT));
    }

    return (
      <>
        <Script
          id="cloudflare-turnstile"
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onLoad={announceScriptReady}
          onReady={announceScriptReady}
          onError={announceScriptError}
        />
        <div
          ref={containerRef}
          className="min-h-[65px] w-full overflow-hidden"
          aria-label={ariaLabel}
        />
        {showVerificationStatus && verified && (
          <p role="status" aria-live="polite" className="mt-2 text-xs leading-5 text-positive">
            Verificação de segurança concluída.
          </p>
        )}
      </>
    );
  },
);
