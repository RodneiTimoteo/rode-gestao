"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { TurnstileWidget, type TurnstileWidgetHandle } from "@/features/auth/components/turnstile-widget";
import { startDemoAccess } from "@/features/auth/demo-access";
import {
  getDemoVerificationPresentation,
  isDemoAccessButtonDisabled,
  type DemoVerificationState,
} from "@/features/auth/demo-access-panel-state";
import { createClient } from "@/lib/supabase/client";

type Feedback = {
  kind: "error" | "success";
  message: string;
};

export function DemoAccessPanel({
  nextPath,
  turnstileSiteKey,
}: {
  nextPath: string;
  turnstileSiteKey: string;
}) {
  const router = useRouter();
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const [captchaToken, setCaptchaToken] = useState("");
  const [verificationState, setVerificationState] = useState<DemoVerificationState>("pending");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const handleToken = useCallback((token: string) => {
    setCaptchaToken(token);
    setVerificationState("verified");
    setFeedback(null);
  }, []);

  const handleExpired = useCallback(() => {
    setCaptchaToken("");
    setVerificationState("expired");
  }, []);

  const handleTurnstileError = useCallback(() => {
    setCaptchaToken("");
    setVerificationState("error");
  }, []);

  const handleTurnstileTimeout = useCallback(() => {
    setCaptchaToken("");
    setVerificationState("timeout");
  }, []);

  function resetCaptcha() {
    setCaptchaToken("");
    const resetStarted = turnstileRef.current?.reset() ?? false;
    setVerificationState(resetStarted ? "pending" : "error");
  }

  async function exploreDemo() {
    if (isDemoAccessButtonDisabled(verificationState, pending)) return;
    setPending(true);
    setFeedback(null);

    const result = await startDemoAccess(createClient(), captchaToken);

    if (result === "granted" || result === "existing_permanent_session") {
      setFeedback({ kind: "success", message: "Acesso liberado. Abrindo o Dashboard…" });
      router.replace(nextPath);
      router.refresh();
      return;
    }

    setPending(false);
    if (result === "captcha_missing") {
      setFeedback({
        kind: "error",
        message: "Conclua a verificação de segurança antes de explorar a demonstração.",
      });
      return;
    }

    resetCaptcha();
    setFeedback({
      kind: "error",
      message: result === "grant_failed"
        ? "A demonstração não está disponível agora. Tente novamente mais tarde."
        : "Não foi possível iniciar a demonstração. Refaça a verificação e tente novamente.",
    });
  }

  const feedbackId = feedback ? "demo-access-feedback" : undefined;
  const verification = getDemoVerificationPresentation(verificationState);
  const buttonDisabled = isDemoAccessButtonDisabled(verificationState, pending);

  return (
    <section
      aria-labelledby="demo-access-title"
      className="relative overflow-hidden rounded-2xl border border-brand/25 bg-brand-soft/55 p-4 shadow-[0_12px_28px_rgb(139_101_31/0.10)] sm:p-5"
    >
      <div aria-hidden="true" className="absolute -right-10 -top-12 size-32 rounded-full bg-brand/10 blur-2xl" />
      <div className="relative">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand/20 bg-elevated/75 text-brand shadow-[var(--shadow-sm)]">
            <Icon name="sparkles" className="size-[19px]" />
          </span>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-brand">Portfólio interativo</p>
            <h2 id="demo-access-title" className="mt-1 text-base font-semibold tracking-[-0.02em] text-strong">Explore o RODE Gestão</h2>
            <p className="mt-1 text-xs leading-5 text-muted">Navegue por dados fictícios com acesso temporário e somente leitura. Não é necessário cadastro.</p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-line/70 bg-elevated/65 p-3">
          <TurnstileWidget
            ref={turnstileRef}
            siteKey={turnstileSiteKey}
            onToken={handleToken}
            onExpired={handleExpired}
            onTimeout={handleTurnstileTimeout}
            onError={handleTurnstileError}
            showVerificationStatus={false}
          />
          <div
            role={verification.kind === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`mt-2 flex flex-wrap items-center gap-2 text-xs leading-5 ${verification.kind === "success" ? "text-positive" : verification.kind === "error" ? "text-danger" : "text-muted"}`}
          >
            {verification.kind === "pending" && (
              <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-current/25 border-t-current" />
            )}
            <span>{verification.message}</span>
            {verification.retryable && (
              <button
                type="button"
                onClick={resetCaptcha}
                className="rounded-lg border border-current/25 px-2 py-1 font-semibold transition-colors hover:bg-danger-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/25"
              >
                Tentar novamente
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <p
            id="demo-access-feedback"
            role={feedback.kind === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`mt-3 rounded-xl border px-3 py-2 text-xs leading-5 ${feedback.kind === "error" ? "border-danger/20 bg-danger-soft text-danger" : "border-positive/20 bg-positive-soft text-positive"}`}
          >
            {feedback.message}
          </p>
        )}

        <button
          type="button"
          onClick={exploreDemo}
          disabled={buttonDisabled}
          aria-busy={pending}
          aria-describedby={feedbackId}
          className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand shadow-[0_10px_24px_rgb(139_101_31/0.18)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-soft active:translate-y-0 disabled:cursor-wait disabled:opacity-65 disabled:hover:translate-y-0"
        >
          {pending ? (
            <><span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />Preparando acesso…</>
          ) : (
            <><Icon name="sparkles" className="size-4" />Explorar demonstração</>
          )}
        </button>
      </div>
    </section>
  );
}
