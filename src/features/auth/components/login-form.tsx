"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { PasswordField } from "@/features/auth/components/password-field";
import { getFriendlyAuthError } from "@/lib/auth/messages";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ nextPath, initialMessage, initialError }: { nextPath: string; initialMessage?: string; initialError?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError ?? "");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const formData = new FormData(event.currentTarget);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: String(formData.get("email") ?? "").trim(),
        password: String(formData.get("password") ?? ""),
      });
      if (signInError) throw signInError;
      router.replace(nextPath);
      router.refresh();
    } catch (authError) {
      setError(getFriendlyAuthError(authError));
      setLoading(false);
    }
  }

  const feedbackId = error ? "login-error" : initialMessage ? "login-message" : undefined;

  return (
    <form onSubmit={handleSubmit} aria-busy={loading} className="space-y-5">
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium text-strong">E-mail</label>
        <div className="relative">
          <Icon name="mail" className="pointer-events-none absolute left-3.5 top-1/2 size-[17px] -translate-y-1/2 text-subtle" />
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            autoFocus
            aria-invalid={error ? true : undefined}
            aria-describedby={feedbackId}
            className="h-12 w-full rounded-xl border border-line bg-elevated/80 pl-10 pr-4 text-sm text-strong outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-subtle hover:border-brand/35 focus:border-brand focus:bg-elevated focus:ring-4 focus:ring-brand-soft"
            placeholder="voce@empresa.com.br"
          />
        </div>
      </div>

      <PasswordField describedBy={feedbackId} invalid={Boolean(error)} />

      <div className="flex justify-end">
        <Link href="/recuperar-senha" className="rounded-md text-sm font-medium text-brand underline-offset-4 hover:underline">Esqueci minha senha</Link>
      </div>

      {initialMessage && !error && <p id="login-message" role="status" className="rounded-xl border border-positive/20 bg-positive-soft px-4 py-3 text-sm leading-6 text-positive">{initialMessage}</p>}
      {error && <p id="login-error" role="alert" className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm leading-6 text-danger">{error}</p>}

      <button type="submit" disabled={loading} className="flex h-12 w-full items-center justify-center rounded-xl bg-brand px-5 text-sm font-semibold text-on-brand shadow-[0_10px_24px_rgb(139_101_31/0.18)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-brand-strong hover:shadow-[0_14px_30px_rgb(139_101_31/0.22)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0">
        {loading ? <><span aria-hidden="true" className="mr-2 size-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />Entrando…</> : "Entrar"}
      </button>
    </form>
  );
}
